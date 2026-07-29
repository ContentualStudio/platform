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

The ID is derived from the fact, never generated — specifically, from values
produced by the *same conditional write* that gates the emit. Then a request
that loses the gate produces no ID at all; a request that wins and rolls back
re-derives the same ID on retry; a genuinely new occurrence wins the gate
again and mints a new discriminator. One predicate to reason about per event,
not two.

An ID reused for a *different* event name or payload raises
`ContentEventCollisionError` rather than being silently kept or overwritten —
two distinct facts sharing an identity would mean one of them is dropped.

Every builder lives in `api/src/content-engine/event-ids.ts`, one per event,
typed so a thirteenth event fails to compile there before it fails anywhere
else:

| Event | Stable event ID | Gate — emit iff it returns a row |
| --- | --- | --- |
| `programme.started` | `programme.started:{userId}:{programmeId}` | the `challenge_setup` UPDATE `WHERE "programmeStartedAt" IS NULL` |
| `task.completed` | `task.completed:{userId}:{programmeId}:{taskId}:{localDate}` | `INSERT programme_task_progress ... ON CONFLICT ("userId","programmeId","taskId","outcome","localDate") DO NOTHING RETURNING "id"` |
| `task.skipped` | `task.skipped:{userId}:{programmeId}:{taskId}:{localDate}` | the same insert, `outcome = 'skipped'` |
| `week.completed` | `week.completed:{userId}:{programmeId}:{weekIndex}` | `INSERT programme_week_completion ... ON CONFLICT ("userId","programmeId","weekIndex") DO NOTHING RETURNING "id"` |
| `streak.reached` | `streak.reached:{userId}:{runOrdinal}:{streakLength}` | the `user_streak` seed/extend/roll-over statement, `RETURNING "runOrdinal","currentLength"` |
| `streak.broken` | `streak.broken:{userId}:{runOrdinal}` | `UPDATE user_streak SET "brokenAt" = now() WHERE "brokenAt" IS NULL AND "lastActiveDate" < $day - 1 RETURNING ...` |
| `streak.resumed` | `streak.resumed:{userId}:{runOrdinal}` (the new run) | the roll-over `UPDATE` that incremented `runOrdinal` |
| `level.changed` | `level.changed:{userId}:{changeOrdinal}` | `UPDATE user_level ... WHERE "level" <> $next RETURNING previous."level","changeOrdinal"` |
| `programme.completed` | `programme.completed:{userId}:{programmeId}` | `INSERT programme_completion ... ON CONFLICT ("userId","programmeId") DO NOTHING RETURNING "completionOrdinal"` |
| `programme.count_reached` | `programme.count_reached:{userId}:{count}` | the same insert's returned ordinal |
| `platform.connected` | `platform.connected:{userId}:{platform}:{connectionOrdinal}` | `INSERT platform_connection ... ON CONFLICT ("userId","platform") WHERE "disconnectedAt" IS NULL DO NOTHING RETURNING "connectionOrdinal"` |
| `follower.milestone` | `follower.milestone:{userId}:{tier}` | `INSERT follower_milestone ... ON CONFLICT ("userId","tier") DO NOTHING RETURNING "tier"` |

The four subtle ones:

- **`streak.reached`** — within one run, lengths increase strictly by 1, so a
  length is reached once; a retry re-derives the same ID. After a break
  `runOrdinal` increments, so day 7 of run 2 is a genuinely new event. Without
  `runOrdinal` a re-reached 7 would be silently swallowed; without
  `streakLength` every day of a run would collide.
- **`task.completed`** — `localDate` makes a task completable once per
  user-local day. A double-tap or retry the same day is a no-op; a redo
  tomorrow is a new event. An undo-and-redo within the same day is swallowed
  on purpose — a same-day correction is not a second achievement.
- **`follower.milestone`** — a tier is crossed once per user, permanently. It
  is keyed `(userId, tier)`, not `(userId, platform, tier)`: the vocabulary's
  payload has no `platform` field, so a user crossing 100 followers on two
  platforms must emit one event, not two. `platform` is an audit column on
  `follower_milestone` only.
- **`programme.count_reached`** — `count` is the ordinal minted by the gating
  insert, exactly-once per value by construction. It fires on *every*
  completion (1, 2, 3…), not only at "milestone" counts; thresholding is the
  rule author's job via `operatorTokens.gte`.

Banned in every builder: `Date.now()`, `new Date()`, `randomUUID()`, a
database `now()`, or an auto-increment primary key read back after the fact —
anything that could differ between a request and its retry.

### Facts that repeat

`runOrdinal`, `localDate`, and `completionOrdinal` all exist for the same
reason: the same *kind* of fact (a streak length, a task, a programme
completion) can legitimately happen more than once for one user, and the
stable ID has to tell those occurrences apart without also mistaking a retry
for a new one. Each is minted by the same gate that decides whether the
occurrence is new at all — never computed separately from it — so the two can
never disagree.

### Dispatch order is the batch, not `createdAt`

All writes inside one fact transaction share Postgres's transaction
timestamp, so `SELECT ... ORDER BY "createdAt"` cannot reliably recover the
order events were emitted in when several came from one commit. The order
that matters — cause before effect, e.g. `task.completed` before
`week.completed` before `streak.*` before `level.changed` — is the order
events were added to the `ContentEventBatch` inside the transaction, and
`dispatchAfterCommit` delivers them sequentially in that array order. Treat
`createdAt` as a rough audit timestamp, not a sequence number.

### `streak.broken` is observed, not scheduled

A streak break has no write path of its own the way a completion does —
nothing "happens" when a streak lapses. `GamificationService` reports it
through two paths that share one predicate
(`"lastActiveDate" < $day - 1`, `"brokenAt" IS NULL`):

- **Eager**: `recordStreakBreaks()`, called by `POST /gamification/streak-sweep`,
  the caller-triggered stand-in for a scheduled sweep that does not exist yet.
- **Lazy**: the roll-over branch of `recordTaskCompletion()`, discovered the
  next time the user completes a task after a gap.

Whichever runs first sets `brokenAt` and emits; the other is a no-op by
construction (`brokenAt IS NOT NULL`), and even if both somehow raced, the
identical stable ID makes the second emit a replay, not a collision.

### `programme.completed` is explicit, not derived

Completion is its own write path (`ProgressionService.completeProgramme()`),
not inferred from "every task done". The task set backing week/programme
progress is `programme-task-content.ts`, an in-memory mock, and the
`programme_tasks` mirror it stands in for is unpopulated — deriving
completion from it would tie a durable fact to a value that can change under
the mock. `completeProgrammeInTransaction(manager, batch, userId)` is public
with that exact signature so a future auto-trigger (once the task set is a
real mirror) becomes a second *caller* of this method — never a second emit
site.

## Retry

`ContentEventDispatcher.dispatch(eventId)` claims one available row and
delivers it. `dispatchPending(limit)` sweeps rows left pending by a previous
failure — that is the operational retry entry point.

A failed delivery is never discarded. The row stays `pending` with its
`lastError`, its claim released, and `availableAt` pushed out by
`min(30s * 2^(attemptCount - 1), 15m)`.

There is **no scheduled worker calling `dispatchPending()`**. A row left pending
by a failed delivery is retried only when something calls that path — today
that is the operational runner below, invoked deliberately. Until a sweep
exists, a failed event waits rather than recovering on its own.

## The evaluator is active

`CONTENT_EVENT_EVALUATOR` is bound to `RuleEvaluatorService`, and
`CONTENT_ENGINE_EFFECT_DISPATCHER` to `ContentEngineEffectRouter`. Both were
previously bound to a provider that threw, so that events accumulated as
`pending` rather than draining into a no-op.

### Draining the backlog

Events that piled up while the placeholder was bound are **not** replayed
automatically. Drain them explicitly, in bounded batches, after deploying:

```bash
yarn workspace @contentual/api replay:pending --dry-run
yarn workspace @contentual/api replay:pending --batch 25 --max 500
```

The runner boots a full Nest application context, so the replay goes through
exactly the providers production uses. It is safe to re-run and safe to
interrupt: every event takes the same claim, reservation and dedupe path as a
live delivery, so a replayed event cannot re-fire a rule that already fired.
Each batch prints delivered/failed counts; failures stay pending with their
backoff. Watch the pending count fall and PostHog for per-rule detail.

### How a rule is evaluated

For one delivered event, in `sourceDocumentId` order so a replay behaves like
the original run:

1. **Selection.** `EngineRuleRepository` reads `engine_rules` from app Postgres
   with a single parameterised `SELECT`, filtered to `active = true` and the
   emitted `triggerEvent`. Payload/the CMS is absent from this path entirely —
   no Payload import, no HTTP call, no mirror write. Rows are re-validated
   against the vocabulary rather than trusted, because a mirror row can predate
   a vocabulary change; an unparseable row is reported and skipped.
2. **Conditions.** Conditions are ANDed and short-circuit at the first failure.
   A rule with zero conditions qualifies — it listens for the event itself.
   `event`-source fields resolve from the validated payload only; the envelope
   and the user row are unreachable. `user`-source fields resolve through the
   allowlisted attributes below. A null or missing actual value never matches.
3. **Reservation.** A qualifying rule reserves through `FiringLedgerService`.
   Only `fresh: true` permits an effect. `once_per_user_per_programme` takes its
   `programmeId` from the event payload alone — never from effect parameters,
   which are authored text and could name any programme.
4. **Effect.** Fresh reservations are handed to the effect dispatcher. The
   evaluator never marks a reservation `fired`: completion belongs to the
   handler, which alone knows whether its write can share a transaction with the
   fired-mark, needs `ledgerId` as an idempotency key, or goes through an
   outbox. A handler that throws leaves the reservation untouched, so the
   ledger's lease expiry arbitrates the retry.

Steps 2–4 live in `RuleFiringService`, not in the evaluator. The on-demand
backfill below calls that same service, so "same conditions, same dedupe key,
same gate" is a property of the code rather than a promise two implementations
have to keep in step.

### User attributes

Six attributes are readable from conditions, all from app Postgres in one query
per user per evaluation run:

| Attribute | Source |
| --- | --- |
| `user_type` | `user_profile."userType"` |
| `experience_level` | `user_profile."experienceLevel"` |
| `lifetime_task_completions` | count of `programme_task_progress` rows with `outcome = 'completed'` |
| `programmes_completed` | count of `programme_completion` rows |
| `subscription_status` | always `null` — nothing owns it yet |
| `is_founding_creator` | always `null` — nothing owns it yet |

The last two resolve to `null` rather than being inferred. A guess (from account
age, from a payments table that does not exist) would make authored rules
confidently wrong; `null` never matches, which is the safe default until product
decides where they live.

### Error isolation

Rules are authored separately by people who cannot see each other's work, so one
bad rule must never silence the rest. A parse failure, an unusable condition, a
reservation somebody else holds, a throwing handler, or a failing observer
affects exactly one rule; evaluation continues with the next.

Isolation is not the same as forgetting. Once every rule has been attempted and
the run reported, `evaluate()` rejects if any rule's work is *unfinished and
worth retrying*, which leaves the outbox row `pending` so the event comes back.
Retrying is safe because the ledger already dedupes: a rule that fired reports
`already_fired` on the next pass and is skipped, so no successful effect runs
twice.

Two kinds of failure are distinguished, because retrying only helps one of them:

| Outcome | Retried? |
| --- | --- |
| Transient effect failure, condition read failure, reserve failure | yes |
| `EffectTargetUnavailableError` — target row absent from the mirror | yes |
| `reservation_held` — a previous attempt still owns the key | yes |
| `EffectTargetInactiveError` — target row present, `active = false` | no |
| `PermanentEffectError` — missing/blank parameter, `grant_call` | no |
| Unparseable mirror row | no |

An **absent** target is deliberately not permanent. The rule mirror and the
programme/badge/call-type mirrors synchronise from the CMS independently, on a
job that drains about once a minute, so a rule routinely reaches app Postgres
before the target it names. Acknowledging that ordinary race would lose the
effect for good; retrying costs one backed-off redelivery and resolves itself
when the target's mirror job lands.

An **inactive** target is the opposite case and is permanent. The row arrived
intact and says `active = false` — an editorial decision, not a lag. Retrying
would hold the event pending until somebody happened to re-enable the badge,
which may be never. The handler therefore reads the flag rather than filtering
on it: `WHERE "sourceDocumentId" = $1` returning no row means "not yet", while a
row with `active = false` means "no".

Without this, a handler failure would return normally, the event would be
marked `delivered`, and nothing would look at it again — an `every_time` rule
would lose its firing permanently, since its dedupe key is that event's id and
the event would never be evaluated a second time.

Selecting the rules is the other rejection: if that fails no rule has been
considered at all, so the event has not been evaluated.

### The five v1 effects

A fresh reservation is routed by `effectType` to one handler, whose write and
the ledger's fired-mark share one transaction. If the completion is refused —
a lease taken over mid-flight — the effect rolls back with it, so a handler can
never leave an effect behind that the ledger does not record.

| Effect | Records | Target validated against |
| --- | --- | --- |
| `suggest_programme` | `engine_programme_suggestion` | `programme` mirror row exists |
| `unlock_programme` | `engine_programme_unlock` | `programme` mirror row exists |
| `prompt_call` | `engine_call_prompt` | active `engine_call_types` row |
| `award_badge` | `user_achievement` + `badge_cooldown_queue` | active `engine_badges` row |
| `in-app-message` | `engine_in_app_message` | non-empty message |

Each handler writes only per-user rows scoped to the acting user, never the
rules mirror and never Payload. Surfacing lives elsewhere: Progression reads the
suggestions and unlocks and resolves which suggestion wins, Gamification drains
the cooldown queue and renders the celebration, Coaching Calls shows the prompt,
Notifications delivers the message.

Targets are checked at execution time rather than by foreign key, because the
mirrors synchronise from the CMS independently of firings — an FK would fail a
legitimate firing merely because a mirror row had not landed yet.

`award_badge` is the only handler with dedupe of its own. The firing ledger keys
on the rule, so it cannot see two *different* rules awarding the same badge; a
unique index on `(userId, badgeId)` catches that. The cooldown queue is only
enqueued when the achievement insert actually inserted, so a re-award never
queues a second celebration. Awarding never fires a celebration directly — the
24-hour cooldown queue governs it.

`grant_call` has no handler. It is rejected at author time, so a rule carrying
it should not exist; if one reaches dispatch it is reported as an effect failure
and never executed rather than being given a quiet no-op.

Effect failures are reported to PostHog as an effect-stage failure for that rule
alone. Other rules still run, and the user's originating write is untouched
because it committed before evaluation began. A malformed parameter or a deactivated target is
permanent and the event completes; a target that has not mirrored yet is retried
until it arrives.

### Observability

`PostHogRuleEvaluationObserver` captures three events:

| PostHog event | Keyed on | When |
| --- | --- | --- |
| `content_engine_evaluation` | the acting user | once per run, with considered/qualified/fired rule ids, their counts, and skipped/failed rules with reasons |
| `content_engine_rule_error` | the acting user | once per per-rule failure, with `ruleId` and the failing stage (`parse`, `condition`, `reserve`, `effect`) |
| `content_engine_backfill` | `content-engine-backfill` | once per on-demand backfill run, with scanned/fired/skipped/failed counts and why it stopped |

A backfill is an operator's decision, not a user's, so it is captured against a
fixed operational identity rather than landing in the analytics timeline of
whichever user happened to be scanned.

Properties are rule identifiers, counts and reasons only — never condition
values, effect parameters or event payloads.

Capture is best-effort and disabled entirely when `POSTHOG_API_KEY` is unset.
An observer that threw would turn an analytics outage into an event-delivery
outage: the dispatcher would read the evaluation as failed, leave the event
pending, and re-run every effect that had already fired on the next attempt.

## Rolling a new rule out to existing users

Firing is **forward-only**. Adding or activating a rule in the CMS fires it on
events emitted afterwards and replays nothing — no past event is re-delivered,
and the outbox is not rewound.

To catch up users whose *current* state already satisfies a new rule, an
operator triggers a backfill for one rule at a time.

### It is a queued job, not a request

A rollout is recorded in `engine_rule_backfill_run` and worked off by
`RuleBackfillWorker`, which polls the queue inside the API process (every 30 s
by default, `CONTENT_ENGINE_BACKFILL_POLL_MS`). **No script has to be run** — an
admin-triggered rollout starts on its own; a queue whose consumer has to be
remembered is a to-do item, not a background job. Set
`CONTENT_ENGINE_BACKFILL_WORKER=false` to disable it; the operator scripts set
that for themselves so they do not race the work they were started to do.

Running on several replicas is safe: claiming uses `FOR UPDATE SKIP LOCKED` and
a fenced lease, so a second instance takes a different run.
It is deliberately not executed inline: a backfill can outlive any sensible HTTP
timeout, and tying its survival to the connection that asked for it would lose
the operator's request, the progress made, and the record that it happened.

The run row carries the keyset cursor, so a worker resumes where the last claim
stopped. **A crash, a deploy or a disconnect costs at most one page.** Claims are
leased and fenced exactly as `FiringLedgerService` fences a reservation, and use
`FOR UPDATE SKIP LOCKED`, so more than one worker can run safely.

A partial unique index allows one live run per rule, so an operator who clicks
twice is told the rollout is already under way rather than handed a second run
that does nothing.

**From the admin engine view** (`CONTENT_ENGINE_ADMIN_TOKEN` required — the guard
fails closed, so an unset token rejects everything):

```
POST /admin/content-engine/backfills   { "ruleId": "...", "dryRun": true }   -> 202 { id, ... }
GET  /admin/content-engine/backfills/:id                                      -> status + counts
GET  /admin/content-engine/backfills?ruleId=...                               -> recent runs
```

A refusal comes back as 422 with its reason, so the view can say "activate the
rule first" rather than "something went wrong".

**From the command line:**

```bash
# queue a rollout and work it off here
yarn workspace @contentual/api backfill:rule --rule <sourceDocumentId> --dry-run
yarn workspace @contentual/api backfill:rule --rule <sourceDocumentId>

# queue only; a worker elsewhere picks it up
yarn workspace @contentual/api backfill:rule --rule <id> --queue-only

# work off whatever the admin view queued
yarn workspace @contentual/api backfill:worker
```

Start with `--dry-run`: it walks the same scanners and reports the same reach
without reserving or firing anything.

### What it reports

Both, because they are different questions:

| | Meaning |
| --- | --- |
| `users.inScope` | `COUNT(DISTINCT "userId")` over the scan's own predicate |
| `users.fired` / `skipped` / `failed` | distinct users **this run** reached, by outcome |
| `candidates.*` | scanned / fired / skipped / failed, in candidates |

The acceptance criteria are stated in users; a scan is expressed in candidates,
and a user can produce several — one per completed programme, one per follower
tier cleared. Conflating them would let one user count three times.

The per-outcome user counts come from `engine_rule_backfill_run_user`, one row
per user per run. The firing ledger cannot answer this: it records that a rule
fired for a user, never *which* rollout caused it, so counting it would fold in
everyone who fired live beforehand and everyone an earlier run reached — and
could report more users fired than the run had candidates. A user seen on
several candidates keeps the strongest outcome (fired > failed > skipped).

All four counts are **queries, not tallies accumulated by the worker**. A `Set`
would hold the user table in memory and, worse, would reset every time a resumed
run picked up from its cursor — reporting different numbers for the same rollout
depending on how often it was interrupted.

### What a backfill is, and is not

It is **not** a replay of history. Nothing is written to `content_engine_events`
and no past event is reconstructed. A scanner reads the stored state for one
event family, builds an in-memory envelope per candidate, and asks the rule
about it.

It reports **current** state only, so a fact that has stopped being true is not
a candidate — that is a predicate in the scan, not a filter applied afterwards:

| Family | Scanned state | Liveness predicate |
| --- | --- | --- |
| `programme.completed` | `programme_completion` rows | — (a completion is permanent) |
| `programme.count_reached` | count of `programme_completion` per user, at the current total | — |
| `programme.started` | `challenge_setup` assignment | `programmeStartedAt IS NOT NULL` |
| `week.completed` | `programme_week_completion` rows | — |
| `task.completed` / `task.skipped` | `programme_task_progress` rows by outcome | — |
| `streak.reached` | `user_streak` at its current length | `brokenAt IS NULL` |
| `streak.broken` | `user_streak` currently lapsed | `brokenAt IS NOT NULL` |
| `streak.resumed` | `user_streak` on a comeback run | `brokenAt IS NULL AND runOrdinal > 1` |
| `level.changed` | `user_level` at its current level | `changeOrdinal > 0` |
| `platform.connected` | `platform_connection` rows | `disconnectedAt IS NULL` |
| `follower.milestone` | latest `follower_snapshot` per user, expanded to every tier it clears | — |

Per-user state yields one candidate per user at the value they hold *now* — a
12-day streak produces one candidate, not twelve; a user on their fifth
programme produces one candidate for 5, not five for 1..5. The crossings in
between are history.

### Why re-running is safe

Every candidate goes through `RuleFiringService` — the same conditions, the same
dedupe-scope key and the same `FiringLedgerService.reserve()` gate as a live
firing. A user who already fired the rule, live or in a previous run, collides
on the ledger's unique index and is skipped. Stopping a backfill halfway costs
only the work not yet done.

Candidate event IDs are built with `contentEventIds`, identical to the ones the
live emitter would produce. That matters under `every_time`, where the dedupe
key *is* the event ID: a backfilled firing and a later live firing of the same
fact resolve to one key, so the effect runs once.

### What a backfill refuses

| Refusal | Meaning |
| --- | --- |
| `rule_not_found` | no rule with that `sourceDocumentId` is mirrored |
| `rule_inactive` | the rule is switched off — activate it first. Backfilling it would fire effects for a rule that fires for nobody live, and the ledger would then report `already_fired` when it was eventually switched on |
| `rule_invalid` | the mirrored row does not parse against the vocabulary |
| `unreconstructible_condition` | the rule conditions on a payload field current state cannot recover |

The last one covers `level.changed`'s `previousLevel` and `task.skipped`'s
`consecutiveSkipCount`: both were running values at the moment of the live
event and neither is stored. The payload carries a schema-valid placeholder so
the envelope is well-formed, and any rule that would *read* one is refused
rather than answered against a fabrication.

### Load, and why a capped run still finishes

The scan is keyset-paged (never `OFFSET`, which skips and repeats rows as
concurrent writes shift the window) with a pause between pages — 200 rows and
200 ms by default, and a 100,000-candidate budget.

The budget is a **yield point, not the end of the rollout**. A run that spends it
goes straight back on the queue with its cursor, so other queued runs get a turn
and the worker finishes this one on its next claim without an operator noticing
and asking again.

Two rules make that progress guaranteed rather than hopeful:

- **`already_fired` candidates do not count against the budget.** If they did, a
  capped rerun would spend the whole of it re-skipping the users the previous run
  fired for and would never reach the rest — every rerun reporting success while
  the rollout stayed stuck short of completion.
- **The budget is checked between pages, never mid-page.** Stopping mid-page
  forces a choice between losing the page's unprocessed tail (advance the cursor)
  and re-processing its prefix (rewind it). The rewind is the subtler trap: every
  repeated candidate except `already_fired` ones charges the budget again, so a
  prefix of condition-skipped users larger than the budget makes everything
  behind them permanently unreachable. Finishing the page removes the choice —
  the cursor only advances past candidates actually processed. The cost is that
  a claim overshoots its budget by less than one page, which is why the page size
  is the smaller of the two knobs.

## What is wired today

All twelve v1 events are wired, each from exactly one owning method:

| Event | Owning method | HTTP route | Gate table |
| --- | --- | --- | --- |
| `programme.started` | `ChallengeSetupService.beginProgramme()` | `POST /challenge-setup/begin` | `challenge_setup` (`programmeStartedAt`) |
| `task.completed` | `ProgrammeTaskService.completeTask()` | `POST /programme-tasks/:taskId/complete` | `programme_task_progress` |
| `task.skipped` | `ProgrammeTaskService.skipTask()` | `POST /programme-tasks/:taskId/skip` | `programme_task_progress` |
| `week.completed` | `ProgrammeTaskService.completeTask()` (via `maybeCompleteWeek`) | `POST /programme-tasks/:taskId/complete` | `programme_week_completion` |
| `streak.reached` | `GamificationService.recordTaskCompletion()` | (called from the task-completion path) | `user_streak` |
| `streak.broken` | `GamificationService.recordStreakBreaks()` / `recordTaskCompletion()` | `POST /gamification/streak-sweep` (eager) / task-completion path (lazy) | `user_streak` |
| `streak.resumed` | `GamificationService.recordTaskCompletion()` | (called from the task-completion path) | `user_streak` |
| `level.changed` | `GamificationService.recordTaskCompletion()` | (called from the task-completion path) | `user_level` |
| `programme.completed` | `ProgressionService.completeProgramme()` | `POST /programmes/complete` | `programme_completion` |
| `programme.count_reached` | `ProgressionService.completeProgramme()` | `POST /programmes/complete` | `programme_completion` |
| `platform.connected` | `InstagramService.connect()` | `POST /instagram/connect` | `platform_connection` |
| `follower.milestone` | `InstagramService.connect()` / `syncFollowers()` | `POST /instagram/connect` / `POST /instagram/follower-sync` | `follower_milestone` |

The three deferred families — `post.viral`, `engagement.week_threshold`,
`community.*` — stay unwired: their facts (post-level analytics, per-post
engagement thresholds, community features) are not stored anywhere yet.

### `instagramConnected` is not an event source

The Stage 2 questionnaire's `instagramConnected` answer is a **mock** — a
self-reported checkbox, not a verified platform connection. It must never emit
`platform.connected`. That event belongs to `InstagramService.connect()`, the
real (if still stub-backed) Instagram integration's write path. A test in
`challenge-setup.service.test.ts` pins the ban, and
`instagram.service.test.ts` / `instagram-event.integration.test.ts` pin that
`platform.connected` is reachable only through the `platform_connection` gate.

## Adding a new event integration

1. Add a builder in `event-ids.ts` — the `satisfies` guard will demand it.
2. Write the fact table with a unique key that *is* the emit gate (no
   separate "has this happened" check).
3. Emit inside the same transaction as the winning fact write, through the
   transaction's `EntityManager`, using `ContentEventBatch` to collect the ID.
4. Derive the stable event ID from values the gate itself returned.
5. Dispatch only after that transaction resolves, via `dispatchAfterCommit` —
   never inside the transaction, and never let a dispatch failure fail the
   request.
6. Emit nothing on validation failure, failed write, no-op, or lost race —
   the gate returning no row *is* that case, not a special one.
7. Prove first-write, replay, concurrency, rollback and retry behaviour: unit
   tests via `content-event-fakes.ts` for orchestration, an integration test
   for the gate itself (`ON CONFLICT` behaviour is SQL and cannot be faked).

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

Every domain has its own integration suite alongside this one, each proving
its gate against real Postgres rather than a fake repository:

- `programme-tasks/programme-task-event.integration.test.ts` — including the
  money test: one task completion that finishes a week, extends a streak and
  promotes a level produces four `content_engine_events` rows from a single
  commit, all pending, then all delivered by one `dispatchPending()`.
- `gamification/streak-event.integration.test.ts` — real date arithmetic
  across consecutive days, a gap-then-return roll-over, and eager-sweep /
  lazy-return not double-emitting `streak.broken`.
- `progression/programme-completion-event.integration.test.ts` — ordinal
  minting across multiple completions.
- `instagram/instagram-event.integration.test.ts` — connect, ascending
  milestones, a no-op re-sync, and a reconnect's second `platform.connected`.

Narrated demos, driving the real services against a real database:

```bash
DEMO_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_test \
  yarn workspace @contentual/api demo:task-event

DEMO_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_test \
  yarn workspace @contentual/api demo:instagram-event
```
