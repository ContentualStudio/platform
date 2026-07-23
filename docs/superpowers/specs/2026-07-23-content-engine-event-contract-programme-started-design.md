# Content Engine Event Contract and Programme Start Design

## Scope

This phase implements the shared Content Engine event contract from ClickUp
`86camqcuq` and completes its existing child ticket `86cav420u` by wiring the
one authoritative production write path that exists today:
`programme.started` from `ChallengeSetupService.beginProgramme()`.

The repository does not yet contain authoritative write paths for the other
eleven v1 events. They will not be simulated, emitted from mocks, or inferred
from unrelated writes. The closeout creates a follow-up ClickUp ticket for
those integrations, grouped by their owning domains:

- Programmes and Tasks: `task.completed`, `task.skipped`, `week.completed`.
- Progression: `programme.completed`, `programme.count_reached`.
- Gamification: `streak.reached`, `streak.broken`, `streak.resumed`,
  `level.changed`.
- Instagram: `platform.connected`, `follower.milestone`.

The parent ticket must either remain open for that follow-up or have its scope
revised to “typed event contract plus first production vertical slice.” It
must not be marked complete while retaining acceptance criteria that require
all twelve production integrations.

## Architecture

### Typed event boundary

The vocabulary package remains the only source of event names and payload
schemas. It exports an `EventPayload<Event>` helper derived from
`eventPayloadSchemas`; the API does not restate payload shapes.

`ContentEventEmitter.emit(manager, eventId, eventName, payload)` is the single
write-path entry point. Its generic signature provides compile-time payload
typing, and it runs the selected Zod schema before performing any database
write. A malformed payload rejects before an outbox row is inserted or an
evaluator is called.

For this phase, “emit” means durably accepting a validated event into the
transactional outbox. Evaluator delivery is a separate post-commit operation.
This keeps the event inseparable from its owning fact without running rule
selection or effects inside the fact transaction.

### Transactional outbox

Add `content_engine_events` with:

- `id text primary key`: the stable event ID.
- `eventName text`: a token from the shared vocabulary, enforced in
  application validation rather than duplicated in a database check.
- `userId text`: copied from the validated payload for indexed ownership and
  audit queries.
- `payload jsonb`: the exact schema-validated payload.
- `status text`: `pending` or `delivered`.
- `attemptCount integer`: incremented for every dispatch attempt.
- `availableAt timestamptz`: when retry is allowed.
- `claimToken uuid nullable` and `claimedUntil timestamptz nullable`: a
  short-lived dispatch lease with fencing, so concurrent workers and crashed
  workers cannot deliver or complete the same claim.
- `lastError text nullable`: the most recent evaluator failure.
- `createdAt`, `deliveredAt`: durable lifecycle timestamps.

The migration adds indexes on `(status, availableAt)` and
`(eventName, createdAt)`. It is reversible and covered by disposable-database
integration tests.

`eventId` for the existing programme start is deterministic:
`programme.started:<userId>:<programmeId>`. The same committed fact therefore
has the same identity across request retries. The outbox insert treats an
identical existing event as a no-op and rejects an ID collision whose name or
payload differs.

### Evaluator port and dispatch

`ContentEventEvaluator` is an injection-token interface:

```ts
interface ContentEventEvaluator {
  evaluate(event: ValidatedContentEvent): Promise<void>;
}
```

`ContentEventDispatcher.dispatch(eventId)` atomically claims one available
pending row with a fresh fencing token and a 60-second lease, then calls the
evaluator without holding a database transaction. It marks the row delivered
only when the same claim token still owns the lease. Failure records
`lastError`, releases the claim, and advances `availableAt` by
`min(30 seconds * 2^(attemptCount - 1), 15 minutes)`, leaving the row pending
before rethrowing to the caller. An expired claim can be reclaimed.

The dispatcher also exposes `dispatchPending(limit)` for the evaluator ticket
or an operational worker to retry pending rows. Until the evaluator ticket
registers a real implementation, `ContentEngineModule` binds the port to an
`UnavailableContentEventEvaluator` that throws a clear error. Dispatch
therefore fails visibly and the row remains pending; events are never silently
discarded. This phase does not implement rule selection, condition evaluation,
or effects.

## `programme.started` Data Flow

1. `beginProgramme()` loads the assigned programme and returns immediately for
   an already-started setup.
2. A TypeORM transaction performs the existing conditional update where
   `programmeStartedAt IS NULL`.
3. A losing concurrent request reads the winner and returns without emitting.
4. The winning transaction calls the typed emitter with:

   ```ts
   {
     eventId: `programme.started:${user.id}:${setup.assignedProgrammeId}`,
     eventName: eventNameTokens.programmeStarted,
     payload: {
       userId: user.id,
       programmeId: setup.assignedProgrammeId,
     },
   }
   ```

5. If validation or outbox persistence fails, the transaction rolls back the
   programme-start update.
6. After commit, `beginProgramme()` asks the dispatcher to deliver that event.
   Evaluation never runs while the programme-start transaction is open.
7. A dispatch failure is logged but does not undo or misreport the committed
   programme start. The pending outbox row remains retryable.
8. The existing response shape and scheduling behavior remain unchanged.

All payload values come directly from the authenticated user ID and the
persisted `assignedProgrammeId`. The Stage 2 `instagramConnected` mock remains
unrelated and emits no Content Engine event.

## Module Boundaries

- `@contentual/content-engine-vocabulary`: event names, Zod schemas, and
  derived payload types.
- `content-engine/event-emitter.ts`: validation plus transactional outbox
  insertion.
- `content-engine/event-dispatcher.ts`: post-commit evaluator delivery and
  retry state transitions.
- `content-engine/event-evaluator.port.ts`: evaluator interface and injection
  token.
- `content-engine/entities/content-engine-event.entity.ts`: outbox persistence.
- `ChallengeSetupService`: owns only the programme-start fact transaction and
  calls the Content Engine interfaces.

The Challenge Setup module imports the Content Engine module rather than
accessing the outbox repository directly.

## Error Handling

- Invalid payload: throw before database insertion; the owning transaction
  rolls back.
- Conditional update affects zero rows: emit nothing and return the winner’s
  committed state.
- Outbox insertion failure: propagate; the owning transaction rolls back.
- Stable ID already contains the same event: treat as idempotent success.
- Stable ID contains different event data: throw an integrity error.
- Evaluator unavailable or throws: retain `pending`, record the failure, and
  expose the error to the dispatcher caller.
- Dispatcher crashes after claiming: the 60-second lease expires and another
  call can reclaim the same event.
- A stale dispatcher completes after its lease was reclaimed: its old claim
  token cannot mark the event delivered.
- `beginProgramme()` catches only post-commit dispatch errors, logs the durable
  event ID, and returns its existing successful response.

## Testing

### Unit tests

- Every vocabulary event name accepts its exact payload and rejects missing,
  mistyped, and extra fields through the typed emitter.
- The evaluator is never called for invalid payloads.
- The emitter writes the exact validated envelope and enforces stable-ID
  idempotency.
- The dispatcher marks success delivered and leaves failure pending with
  attempt/error metadata.
- `beginProgramme()` emits once for the winning update, emits nothing for an
  existing start or lost race, preserves its response, and dispatches only
  after the transaction resolves.

### Database integration tests

- Migration up/down/up creates the outbox, indexes, and constraints.
- Concurrent `beginProgramme()` calls produce one start transition and one
  event row.
- Forced outbox persistence failure rolls back `programmeStartedAt`.
- Forced evaluator failure leaves the committed event pending; a later
  `dispatchPending()` delivers the same event.
- Replaying the request creates no second event.

### Regression verification

- Vocabulary tests and ownership lint.
- API unit and disposable-database integration suites.
- API lint and production build.
- Existing challenge-setup response-contract tests.
- Search proves the deferred v1 event families and Stage 2 Instagram mock are
  not used as event sources.

## ClickUp Closeout

After verification:

1. Create one follow-up task in the Contentual list titled
   `[Content Engine] Wire the remaining eleven v1 events from authoritative write paths`.
2. Put the four domain groups and exact event/payload/no-op requirements in its
   description; link it to `86camqcuq`.
3. Mark `86cav420u` complete with test evidence.
4. Either keep `86camqcuq` open and dependent on the follow-up, or revise its
   title and acceptance criteria to the contract-plus-reference-slice scope
   before marking it complete.
