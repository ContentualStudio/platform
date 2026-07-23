# Content Engine events

Every Content Engine rule fires in response to an event. This document covers
how an event gets from a write path into the evaluator, what the outbox table
guarantees, and — importantly — which events are actually wired today.

## Ownership

`@contentual/content-engine-vocabulary` is the only source of event names and
payload schemas. Nothing in `api`, `cms` or the migrations restates a token or
a payload shape; a lint check (`yarn workspace
@contentual/content-engine-vocabulary lint`) fails the build if they do.

`EventPayload<Event>` is derived from the schema map, so a write path that
passes the wrong payload for its event fails to compile rather than failing at
runtime.

## Lifecycle

```text
fact transaction
  -> validate payload
  -> insert pending outbox row
commit
  -> claim with 60-second lease
  -> evaluator
  -> delivered OR pending with backoff
```

The split matters in both directions:

- The event is inserted **inside** the transaction that writes the fact it
  describes. An event can never describe a fact that rolled back, and a fact
  can never commit without its event.
- The evaluator is called **outside** any transaction. Rule evaluation is
  arbitrary work — slow, fallible, and itself writing — so running it inside the
  fact transaction would let a broken rule roll back the user action that
  triggered it.

Delivery is at-least-once, not exactly-once. The window between a successful
`evaluate()` and the fenced completion update cannot be made atomic, so an
evaluator must be idempotent. `event.id` is stable and is the natural
idempotency key.

## The outbox table

`content_engine_events` (migration `1784690000000-ContentEngineEvents`):

| Column | Purpose |
| --- | --- |
| `id` | The caller's **stable** event ID, not a generated key. |
| `eventName` | Vocabulary token. Audit and routing only — deliberately no CHECK constraint copying the tokens. |
| `userId` | Lifted out of the payload so ownership queries are indexed. |
| `payload` | The exact schema-validated payload. |
| `status` | `pending` or `delivered`. |
| `attemptCount` | Incremented by the claim, so a dispatcher that crashes mid-evaluation still backs off. |
| `availableAt` | When the next attempt is allowed. |
| `claimToken` / `claimedUntil` | A 60-second dispatch lease with a fencing token. |
| `lastError` | The most recent evaluator failure. |
| `createdAt` / `deliveredAt` | Lifecycle timestamps. |

Indexes: `IDX_content_engine_events_pending` on `(status, availableAt)` serves
the retry sweep; `IDX_content_engine_events_name_created` on
`(eventName, createdAt)` serves audit reads.

### Stable event IDs

The ID is derived from the fact, never generated. Programme start uses:

```text
programme.started:<userId>:<programmeId>
```

A retried request therefore produces the same ID, and the outbox insert
(`ON CONFLICT ("id") DO NOTHING`) becomes a no-op rather than a second event.
An ID reused for a *different* event name or payload raises
`ContentEventCollisionError` rather than being silently kept or overwritten —
two distinct facts sharing an identity would mean one of them is dropped.

## Retry

`ContentEventDispatcher.dispatch(eventId)` claims one available row and
delivers it. `dispatchPending(limit)` sweeps rows left pending by a previous
failure — that is the operational retry entry point.

A failed delivery is never discarded. The row stays `pending` with its
`lastError`, its claim released, and `availableAt` pushed out by
`min(30s * 2^(attemptCount - 1), 15m)`.

There is no scheduled worker calling `dispatchPending()` yet. Until the
evaluator ticket lands, pending rows accumulate by design — see below.

## The evaluator is not implemented yet

`CONTENT_EVENT_EVALUATOR` is bound to `UnavailableContentEventEvaluator`, which
throws:

```text
Content Engine evaluator is not registered; event remains pending.
```

This is deliberate. A no-op evaluator would mark every event `delivered` and
drain the outbox into nothing; the first sign of it would be a rule that never
fired in production. Throwing keeps every event durable, pending and visible.
Rule selection, condition evaluation and effect handling are not implemented in
this phase.

## What is wired today

**Wired:**

- `programme.started` — `ChallengeSetupService.beginProgramme()`.

**Not wired.** The repository has no authoritative write path for these yet, and
none of them is simulated, inferred from an unrelated write, or emitted from a
mock. Each belongs to its owning domain:

| Domain | Events |
| --- | --- |
| Programmes & Tasks | `task.completed`, `task.skipped`, `week.completed` |
| Progression | `programme.completed`, `programme.count_reached` |
| Gamification | `streak.reached`, `streak.broken`, `streak.resumed`, `level.changed` |
| Instagram | `platform.connected`, `follower.milestone` |

### `instagramConnected` is not an event source

The Stage 2 questionnaire's `instagramConnected` answer is a **mock** — a
self-reported checkbox, not a verified platform connection. It must never emit
`platform.connected`. That event belongs to the real Instagram integration's
write path, once one exists. A test in
`challenge-setup.service.test.ts` pins this.

## Adding a new event integration

1. Emit inside the same transaction as the winning fact write, through the
   transaction's `EntityManager`.
2. Derive a stable event ID from the fact.
3. Dispatch only after that transaction resolves, and treat a dispatch failure
   as a logged warning — the fact committed.
4. Emit nothing on validation failure, failed write, no-op, or lost race.
5. Prove first-write, replay, concurrency, rollback and retry behaviour.

## Local verification

```bash
yarn workspace @contentual/api test
```

The unit suite needs no database.

```bash
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_api_test \
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual \
  yarn workspace @contentual/api test:integration
```

**This suite is destructive and guarded.** It runs the full migration set
against `TEST_DATABASE_URL`, which drops and recreates tables and creates
database roles. `assertDisposableTestDatabase`
(`api/src/database/test-database-guard.ts`) aborts unless the target is a
different database from `DATABASE_URL` and its name contains `test`. Without
`TEST_DATABASE_URL` the suite skips. See [database.md](database.md).

It proves, against real Postgres: one event from two concurrent begins, no
second event on replay, a rolled-back start when the outbox write fails, a
pending-and-retryable row when the evaluator fails, delivery of that same row by
a later `dispatchPending()`, and a reversible migration that round-trips its
`jsonb` and `uuid` columns.
