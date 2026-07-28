# Content Engine event wiring design

## Scope

Wire the eleven remaining v1 Content Engine events — `task.completed`, `task.skipped`, `week.completed`, `streak.reached`, `streak.broken`, `streak.resumed`, `level.changed`, `programme.completed`, `programme.count_reached`, `platform.connected`, `follower.milestone` — onto real write paths, alongside the already-wired `programme.started`. The three deferred families (`post.viral`, `engagement.week_threshold`, `community.*`) are out of scope: nothing in the repository stores the facts they would describe.

Every payload field must be a value already written to app Postgres — no simulated, inferred, or mock-derived data. Where no fact table existed, this ticket adds the smallest one the event needs, then wires emit into the write path that produces it. Backend only; thin controllers where an entry point is needed.

## Architecture

Four new modules — `ProgrammeTasksModule`, `GamificationModule`, `ProgressionModule`, `InstagramModule` — each own one or two write paths and the fact tables behind them. Domain services that need each other's facts call each other directly inside one shared transaction (`ProgrammeTaskService` calls `GamificationService.recordTaskCompletion(manager, batch, ...)` from inside its own `dataSource.transaction()`), so one commit produces every event a single user action causes, and each fact still emits from exactly one method.

Shared scaffolding, extracted from the `programme.started` reference before any new domain used it:

- `event-ids.ts` — one stable-ID builder per event, named-parameter objects, typed so a thirteenth event fails to compile there.
- `event-batch.ts` — `ContentEventBatch` collects emitted IDs inside a transaction; `dispatchAfterCommit` delivers them sequentially, in emit order, after commit, logging and swallowing every failure.
- `common/timezone.ts` — the timezone math `challenge-setup/programmes/schedule.ts` already had, plus `localDateFor()` for binding directly to a Postgres `date` column.
- `content-engine/testing/content-event-fakes.ts` — the unit-test kit (`createTransactionHarness`, `queryRouter`, `fakeEmitter`, `fakeDispatcher`, `unreachable`) every new write path's tests are built from.

Every new fact table's unique key *is* its event's emit gate — there is no separate "has this happened" check. The stable event ID is derived from values that same gate returns, never generated independently (see [content-engine-events.md](../content-engine-events.md#stable-event-ids)).

Two structural decisions worth naming:

- **Level** is lifetime distinct completed tasks against thresholds in a config constant (`gamification/levels.ts`), not a stored threshold — retunable without a migration, and it backs the vocabulary's existing `lifetime_task_completions` user attribute.
- **The task catalogue** (`programme-task-content.ts`) is an in-memory mock, a sibling of `programme-content.ts` rather than a field on `Programme` — `getWelcomeContent()` serialises the whole `Programme` object, so adding a task list there would change a contract that file's header says to keep stable.

## Data model

Four migrations, four new modules, seven new tables plus one read-model column on `challenge_setup` (`programmeCompletedAt`) — see [database.md](../database.md#integration-tests) for the full list. The two corrections that shaped the schema:

- `challenge_setup.programmeCompletedAt` cannot gate `programme.completed`: that table is one row per user, so once set a second programme could never complete. `programme_completion` is keyed `(userId, programmeId)` instead, and its `completionOrdinal` — minted by the same gating insert — is what `programme.count_reached` reports.
- `follower_milestone` is keyed `(userId, tier)`, not `(userId, platform, tier)`: the vocabulary's payload has no `platform` field, so keying per-platform would let a user crossing 100 followers on two platforms emit two byte-identical events.

## Error handling and tests

Every domain follows the same contract: emit nothing on validation failure, failed write, no-op, or lost race; dispatch only after the transaction resolves; never let a dispatch failure fail the request. Unit tests (via `content-event-fakes.ts`) prove orchestration — order, payload shape, that dispatch never runs inside the fact transaction. Gates are SQL and cannot be faked, so each domain also has an integration suite against a real, disposable Postgres database: `programme-task-event.integration.test.ts` (including the four-events-from-one-commit money test), `streak-event.integration.test.ts` (real date arithmetic), `programme-completion-event.integration.test.ts`, and `instagram-event.integration.test.ts`. Narrated demo scripts (`demo:task-event`, `demo:instagram-event`) drive the real services end to end, including failure-then-recovery through `dispatchPending()`.
