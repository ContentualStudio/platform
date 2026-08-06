# Content Engine Event Contract and Programme Start Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the shared typed Content Engine event/outbox contract, complete `programme.started` from its committed write path, and create a follow-up ClickUp subtask for the eleven events whose authoritative domains do not yet exist.

**Architecture:** Write paths validate events through the vocabulary catalogue and insert them into a transactional Postgres outbox alongside the fact they describe. A leased dispatcher calls an injected evaluator only after the fact transaction commits; failures remain pending and retryable. `ChallengeSetupService.beginProgramme()` becomes the first reference integration without changing its HTTP response.

**Tech Stack:** TypeScript 6, NestJS, TypeORM 0.3, PostgreSQL 16, Zod 4, Node test runner, ts-node, Yarn workspaces

## Global Constraints

- Implement ClickUp `86camqcuq` only to the honest scope available now: typed event contract plus the first production vertical slice.
- Fully satisfy child ticket `86cav420u`.
- Do not fake, infer, or emit the remaining eleven events from unrelated writes.
- Create a ClickUp subtask under `86camqcuq` for those remaining eleven events.
- Keep `@contentual/content-engine-vocabulary` as the only source of event names and payload schemas.
- Do not restate event-name tokens or payload schemas in API code, migrations, or tests.
- The programme-start fact update and outbox insert must commit or roll back together.
- Never call the evaluator while the programme-start transaction is open.
- A post-commit evaluator failure must leave the event pending and retryable.
- The Stage 2 `instagramConnected` mock must never emit `platform.connected`.
- Do not implement rule selection, condition evaluation, or effect handlers in this work.
- Preserve unrelated rule-authoring and firing-ledger work already present in the dirty worktree.
- Write each behavioral test first and observe the expected failure before implementing production code.

---

### Task 1: Export event payload types from the vocabulary package

**Files:**
- Modify: `packages/content-engine-vocabulary/src/catalogue.ts`
- Modify: `packages/content-engine-vocabulary/src/index.ts`
- Verify: `packages/content-engine-vocabulary/test/consumer.ts`

**Interfaces:**
- Consumes: `EventName` and `eventPayloadSchemas`.
- Produces:

```ts
export type EventPayload<Event extends EventName> = z.infer<
  (typeof eventPayloadSchemas)[Event]
>;
```

- [ ] **Step 1: Write a compile-time consumer test**

Add exact-payload assignments and `@ts-expect-error` cases to
`packages/content-engine-vocabulary/test/consumer.ts`:

```ts
import {
  eventNameTokens,
  type EventPayload,
} from "@contentual/content-engine-vocabulary";

const programmeStartedPayload: EventPayload<
  typeof eventNameTokens.programmeStarted
> = {
  userId: "user-1",
  programmeId: "programme-1",
};

// @ts-expect-error programme.started requires programmeId
const missingProgramme: EventPayload<
  typeof eventNameTokens.programmeStarted
> = { userId: "user-1" };

void programmeStartedPayload;
void missingProgramme;
```

- [ ] **Step 2: Run the consumer verification and observe failure**

Run:

```bash
yarn workspace @contentual/content-engine-vocabulary verify:consumer
```

Expected: TypeScript fails because `EventPayload` is not exported.

- [ ] **Step 3: Add and export the derived type**

Define `EventPayload` immediately after `eventPayloadSchemas` in
`catalogue.ts`, using the schema map rather than a hand-written payload map.
Export it through `src/index.ts`.

- [ ] **Step 4: Verify vocabulary behavior and ownership**

Run:

```bash
yarn workspace @contentual/content-engine-vocabulary test
yarn workspace @contentual/content-engine-vocabulary lint
```

Expected: all vocabulary tests, consumer checks, and token-ownership checks pass.

- [ ] **Step 5: Commit the vocabulary contract**

```bash
git add packages/content-engine-vocabulary/src/catalogue.ts \
  packages/content-engine-vocabulary/src/index.ts \
  packages/content-engine-vocabulary/test/consumer.ts
git commit -m "feat(content-engine): export typed event payloads"
```

---

### Task 2: Add the durable Content Engine event outbox

**Files:**
- Create: `api/src/content-engine/entities/content-engine-event.entity.ts`
- Create: `api/src/database/migrations/1784690000000-ContentEngineEvents.ts`
- Create: `api/src/database/content-engine-events-migration.test.ts`
- Modify: `api/src/content-engine/content-engine.module.ts`

**Interfaces:**
- Produces:

```ts
export const contentEventStatuses = {
  pending: "pending",
  delivered: "delivered",
} as const;

export class ContentEngineEventEntity {
  id: string;
  eventName: string;
  userId: string;
  payload: Record<string, unknown>;
  status: "pending" | "delivered";
  attemptCount: number;
  availableAt: Date;
  claimToken: string | null;
  claimedUntil: Date | null;
  lastError: string | null;
  createdAt: Date;
  deliveredAt: Date | null;
}
```

- [ ] **Step 1: Write a failing migration contract test**

Create a fake `QueryRunner` test that captures SQL and asserts the migration
creates:

```ts
const requiredFragments = [
  `CREATE TABLE "content_engine_events"`,
  `"id" text PRIMARY KEY`,
  `"eventName" text NOT NULL`,
  `"payload" jsonb NOT NULL`,
  `"status" text NOT NULL DEFAULT 'pending'`,
  `"claimToken" uuid`,
  `"claimedUntil" TIMESTAMP WITH TIME ZONE`,
  `"attemptCount" integer NOT NULL DEFAULT 0`,
  `"availableAt" TIMESTAMP WITH TIME ZONE`,
  `"IDX_content_engine_events_pending"`,
  `"IDX_content_engine_events_name_created"`,
];
```

Also assert `down()` drops `content_engine_events`.

- [ ] **Step 2: Run the focused test and observe failure**

Run:

```bash
cd api
node --require ts-node/register --test \
  src/database/content-engine-events-migration.test.ts
```

Expected: module-not-found failure for the new migration.

- [ ] **Step 3: Implement the entity**

Map the exact table contract:

```ts
@Entity({ name: "content_engine_events" })
export class ContentEngineEventEntity {
  @PrimaryColumn("text")
  id!: string;

  @Column("text")
  eventName!: string;

  @Column("text")
  userId!: string;

  @Column("jsonb")
  payload!: Record<string, unknown>;

  @Column("text", { default: contentEventStatuses.pending })
  status!: ContentEventStatus;

  @Column("integer", { default: 0 })
  attemptCount!: number;

  @Column("timestamptz", { default: () => "now()" })
  availableAt!: Date;

  @Column("uuid", { nullable: true })
  claimToken!: string | null;

  @Column("timestamptz", { nullable: true })
  claimedUntil!: Date | null;

  @Column("text", { nullable: true })
  lastError!: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @Column("timestamptz", { nullable: true })
  deliveredAt!: Date | null;
}
```

- [ ] **Step 4: Implement the reversible migration**

Create `content_engine_events`, its two indexes, and a status check limited to
`pending`/`delivered`. Do not duplicate the twelve event tokens as a check
constraint. `down()` drops only the outbox table.

- [ ] **Step 5: Register the entity**

Add `ContentEngineEventEntity` to
`TypeOrmModule.forFeature([...])` in `ContentEngineModule`.

- [ ] **Step 6: Run the focused test and API build**

```bash
cd api
node --require ts-node/register --test \
  src/database/content-engine-events-migration.test.ts
cd ..
yarn workspace @contentual/api build
```

Expected: focused test and build pass.

- [ ] **Step 7: Commit the outbox schema**

```bash
git add api/src/content-engine/entities/content-engine-event.entity.ts \
  api/src/database/migrations/1784690000000-ContentEngineEvents.ts \
  api/src/database/content-engine-events-migration.test.ts \
  api/src/content-engine/content-engine.module.ts
git commit -m "feat(content-engine): add durable event outbox"
```

---

### Task 3: Implement the typed transactional emitter

**Files:**
- Create: `api/src/content-engine/content-event.ts`
- Create: `api/src/content-engine/event-emitter.ts`
- Create: `api/src/content-engine/event-emitter.test.ts`

**Interfaces:**
- Produces:

```ts
export interface ContentEvent<Event extends EventName = EventName> {
  id: string;
  eventName: Event;
  userId: string;
  payload: EventPayload<Event>;
}

export class ContentEventValidationError extends Error {}
export class ContentEventCollisionError extends Error {}

export class ContentEventEmitter {
  emit<Event extends EventName>(
    manager: EntityManager,
    input: {
      eventId: string;
      eventName: Event;
      payload: EventPayload<Event>;
    },
  ): Promise<ContentEvent<Event>>;
}
```

- [ ] **Step 1: Write failing validation tests**

Cover:

```ts
await assert.rejects(
  () =>
    emitter.emit(manager, {
      eventId: "programme.started:user-1:p-1",
      eventName: eventNameTokens.programmeStarted,
      payload: { userId: "user-1" } as never,
    }),
  ContentEventValidationError,
);
assert.equal(managerQueries.length, 0);
```

Add malformed cases for missing, mistyped, and extra fields. Add one valid
case for every event in `eventNameTokens` using the canonical sample payloads
already present in the vocabulary tests.

- [ ] **Step 2: Run the focused test and observe failure**

```bash
cd api
node --require ts-node/register --test \
  src/content-engine/event-emitter.test.ts
```

Expected: module-not-found failure.

- [ ] **Step 3: Implement runtime validation**

Select the schema by `eventName`, call `safeParse`, and throw
`ContentEventValidationError` with the Zod issues when parsing fails. Build the
envelope only from `result.data`; this strips no fields because every schema is
strict and rejects extras.

- [ ] **Step 4: Write failing idempotency and collision tests**

Cover:

- first insert returns the validated event;
- a duplicate ID with identical name, user, and payload returns the existing
  event without a second row;
- a duplicate ID with different name or payload throws
  `ContentEventCollisionError`;
- blank event IDs reject before SQL.

- [ ] **Step 5: Implement outbox insertion**

Use the supplied `EntityManager`, never a global repository:

```sql
INSERT INTO content_engine_events
  ("id", "eventName", "userId", "payload")
VALUES ($1, $2, $3, $4::jsonb)
ON CONFLICT ("id") DO NOTHING
RETURNING *
```

If no row is returned, select the existing row and compare
`eventName`, `userId`, and `payload` with `isDeepStrictEqual`.

- [ ] **Step 6: Run emitter and API unit tests**

```bash
cd api
node --require ts-node/register --test \
  src/content-engine/event-emitter.test.ts
cd ..
yarn workspace @contentual/api test
```

Expected: emitter tests pass; default API suite has no new failures.

- [ ] **Step 7: Commit the emitter**

```bash
git add api/src/content-engine/content-event.ts \
  api/src/content-engine/event-emitter.ts \
  api/src/content-engine/event-emitter.test.ts
git commit -m "feat(content-engine): add typed transactional emitter"
```

---

### Task 4: Add the evaluator port and leased dispatcher

**Files:**
- Create: `api/src/content-engine/event-evaluator.port.ts`
- Create: `api/src/content-engine/unavailable-event-evaluator.ts`
- Create: `api/src/content-engine/event-dispatcher.ts`
- Create: `api/src/content-engine/event-dispatcher.test.ts`
- Modify: `api/src/content-engine/content-engine.module.ts`

**Interfaces:**
- Produces:

```ts
export const CONTENT_EVENT_EVALUATOR = Symbol("CONTENT_EVENT_EVALUATOR");

export interface ContentEventEvaluator {
  evaluate(event: ContentEvent): Promise<void>;
}

export interface DispatchResult {
  eventId: string;
  delivered: boolean;
  reason?: "not_found" | "not_available" | "claim_lost";
}

export class ContentEventDispatcher {
  dispatch(eventId: string): Promise<DispatchResult>;
  dispatchPending(limit?: number): Promise<DispatchResult[]>;
}
```

- [ ] **Step 1: Write failing claim tests**

Assert `dispatch()` performs one atomic claim with:

```sql
UPDATE content_engine_events
SET "claimToken" = $2,
    "claimedUntil" = $3,
    "attemptCount" = "attemptCount" + 1
WHERE "id" = $1
  AND "status" = 'pending'
  AND "availableAt" <= now()
  AND ("claimedUntil" IS NULL OR "claimedUntil" <= now())
RETURNING *
```

Assert an unavailable, delivered, or actively claimed row never calls the
evaluator.

- [ ] **Step 2: Run the focused test and observe failure**

```bash
cd api
node --require ts-node/register --test \
  src/content-engine/event-dispatcher.test.ts
```

Expected: module-not-found failure.

- [ ] **Step 3: Implement evaluator port and unavailable provider**

`UnavailableContentEventEvaluator.evaluate()` throws:

```text
Content Engine evaluator is not registered; event remains pending.
```

Bind it with:

```ts
{
  provide: CONTENT_EVENT_EVALUATOR,
  useExisting: UnavailableContentEventEvaluator,
}
```

- [ ] **Step 4: Implement atomic claims**

Use `randomUUID()` for `claimToken`, a 60-second `claimedUntil`, and the
outbox repository’s `query()` method. Do not hold a database transaction while
calling `evaluate()`.

- [ ] **Step 5: Write failing success, failure, and fencing tests**

Cover:

- evaluator success marks `delivered`, sets `deliveredAt`, and clears claim
  fields only when `claimToken` still matches;
- evaluator failure leaves `pending`, stores the error, clears the claim, and
  sets the next `availableAt`;
- retry delay is 30s, 60s, 120s, and capped at 15m;
- a stale token cannot mark a reclaimed event delivered;
- `dispatchPending(25)` selects at most 25 available event IDs and dispatches
  them.

- [ ] **Step 6: Implement completion and retry transitions**

Add a pure helper:

```ts
export function retryDelayMs(attemptCount: number): number {
  return Math.min(30_000 * 2 ** Math.max(0, attemptCount - 1), 900_000);
}
```

Every completion/failure update must include both event ID and claim token in
its `WHERE` clause.

- [ ] **Step 7: Export the event services**

Register and export `ContentEventEmitter` and `ContentEventDispatcher` from
`ContentEngineModule`.

- [ ] **Step 8: Run dispatcher tests, lint, and build**

```bash
cd api
node --require ts-node/register --test \
  src/content-engine/event-dispatcher.test.ts
cd ..
yarn workspace @contentual/api lint
yarn workspace @contentual/api build
```

Expected: all commands pass.

- [ ] **Step 9: Commit the dispatcher**

```bash
git add api/src/content-engine/event-evaluator.port.ts \
  api/src/content-engine/unavailable-event-evaluator.ts \
  api/src/content-engine/event-dispatcher.ts \
  api/src/content-engine/event-dispatcher.test.ts \
  api/src/content-engine/content-engine.module.ts
git commit -m "feat(content-engine): dispatch durable events with leases"
```

---

### Task 5: Wire `programme.started` into `beginProgramme()`

**Files:**
- Modify: `api/src/challenge-setup/challenge-setup.module.ts`
- Modify: `api/src/challenge-setup/challenge-setup.service.ts`
- Modify: `api/src/challenge-setup/challenge-setup.service.test.ts`

**Interfaces:**
- Consumes:

```ts
ContentEventEmitter.emit(manager, input)
ContentEventDispatcher.dispatch(eventId)
eventNameTokens.programmeStarted
```

- Preserves: `beginProgramme(user): Promise<ChallengeSetupStatus>`.

- [ ] **Step 1: Extend the test harness for transactions**

Add a fake `DataSource`/`EntityManager` whose `transaction()` records when the
callback begins and resolves. Inject fake emitter and dispatcher instances into
`ChallengeSetupService`.

- [ ] **Step 2: Write a failing first-start test**

Assert:

```ts
assert.deepEqual(emitted, [
  {
    eventId: "programme.started:user-1:30-day-foundation",
    eventName: eventNameTokens.programmeStarted,
    payload: {
      userId: "user-1",
      programmeId: "30-day-foundation",
    },
  },
]);
assert.deepEqual(dispatched, [
  "programme.started:user-1:30-day-foundation",
]);
assert.equal(dispatchObservedTransactionCommitted, true);
```

Also assert the existing `ChallengeSetupStatus` shape is unchanged.

- [ ] **Step 3: Run the focused service test and observe failure**

```bash
cd api
node --require ts-node/register --test \
  src/challenge-setup/challenge-setup.service.test.ts
```

Expected: constructor/behavior assertions fail because the event dependencies
and transaction do not exist.

- [ ] **Step 4: Import `ContentEngineModule` and inject dependencies**

Update `ChallengeSetupModule.imports` and the service constructor:

```ts
constructor(
  @InjectRepository(ChallengeSetupEntity)
  private readonly setupRepository: Repository<ChallengeSetupEntity>,
  @InjectRepository(UserProfileEntity)
  private readonly profileRepository: Repository<UserProfileEntity>,
  private readonly matcher: ProgrammeMatcher,
  private readonly dataSource: DataSource,
  private readonly eventEmitter: ContentEventEmitter,
  private readonly eventDispatcher: ContentEventDispatcher,
) {}
```

- [ ] **Step 5: Implement the winning transaction**

Move the conditional start update into `dataSource.transaction()`. Use the
transaction’s manager for the setup/profile reads, conditional update, winner
reload, and `eventEmitter.emit()`.

Return a private transaction result:

```ts
interface BeginProgrammeTransactionResult {
  setup: ChallengeSetupEntity | null;
  eventId: string | null;
}
```

Set `eventId` only when `result.affected === 1`.

- [ ] **Step 6: Dispatch after commit**

After `transaction()` resolves:

```ts
if (result.eventId) {
  try {
    await this.eventDispatcher.dispatch(result.eventId);
  } catch (error) {
    this.logger.error(
      `Programme start event ${result.eventId} remains pending`,
      error instanceof Error ? error.stack : String(error),
    );
  }
}
```

Return `toStatus(result.setup)` whether dispatch succeeds or remains pending.

- [ ] **Step 7: Write no-op, race, and failure tests**

Add separate tests proving:

- an existing `programmeStartedAt` emits and dispatches nothing;
- `affected === 0` emits and dispatches nothing and returns the winner;
- emitter failure rejects `beginProgramme()` from inside the transaction;
- dispatcher failure occurs after commit, leaves the successful response
  unchanged, and logs the durable event ID;
- the Stage 2 Instagram mock does not call the emitter.

- [ ] **Step 8: Run challenge and API tests**

```bash
cd api
node --require ts-node/register --test \
  src/challenge-setup/challenge-setup.service.test.ts
cd ..
yarn workspace @contentual/api test
```

Expected: all challenge tests and default API tests pass.

- [ ] **Step 9: Commit the production vertical slice**

```bash
git add api/src/challenge-setup/challenge-setup.module.ts \
  api/src/challenge-setup/challenge-setup.service.ts \
  api/src/challenge-setup/challenge-setup.service.test.ts
git commit -m "feat(content-engine): emit programme started atomically"
```

---

### Task 6: Prove transactional, concurrent, and retry behavior in Postgres

**Files:**
- Create: `api/src/content-engine/programme-start-event.integration.test.ts`
- Modify: `api/src/database/test-database-guard.ts` only if the existing guard
  cannot safely support this suite.

**Interfaces:**
- Uses the real TypeORM migration set, repositories, emitter, dispatcher, and
  `ChallengeSetupService`.
- Uses `TEST_DATABASE_URL`; never uses the application database.

- [ ] **Step 1: Build the guarded integration harness**

Reuse `assertDisposableTestDatabase()`. In `before()`:

```ts
dataSource = new DataSource({
  ...appDataSource.options,
  url: testDatabaseUrl,
} as typeof appDataSource.options);
await dataSource.initialize();
await dataSource.runMigrations();
```

Seed a Better Auth user, user profile, and challenge setup with
`assignedProgrammeId = '30-day-foundation'`.

- [ ] **Step 2: Write the concurrent-start test**

Run two `beginProgramme()` calls with `Promise.all()`. Assert:

```sql
SELECT count(*)::int AS count
FROM content_engine_events
WHERE "eventName" = 'programme.started'
  AND "userId" = 'programme-start-event-user'
```

Expected count: `1`. Also assert `programmeStartedAt` is non-null and both
responses retain the existing shape.

- [ ] **Step 3: Run the focused integration test and observe failure**

```bash
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_api_test \
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual \
yarn workspace @contentual/api test:integration
```

Expected before Tasks 2–5 are complete: missing-table or missing-emission failure.

- [ ] **Step 4: Write the atomic rollback test**

Inject an emitter whose `emit()` throws inside the real transaction. Assert the
service rejects and a fresh query still returns
`programmeStartedAt IS NULL`; assert no outbox row exists.

- [ ] **Step 5: Write the post-commit retry test**

Use a failing evaluator for the first dispatch. Assert:

- `programmeStartedAt` is committed;
- one outbox row remains `pending`;
- `attemptCount = 1`;
- `lastError` contains the evaluator error;
- `availableAt > createdAt`.

Advance `availableAt` with a test-only SQL update, replace the evaluator with a
succeeding fake, call `dispatchPending()`, and assert the same row becomes
`delivered` without a second event.

- [ ] **Step 6: Write migration down/up verification**

Use `ContentEngineEvents1784690000000` directly on a query runner:

- down removes the table;
- up recreates all columns and both indexes;
- a valid row round-trips JSON payload and UUID claim fields.

- [ ] **Step 7: Run the complete API integration suite**

```bash
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_api_test \
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual \
yarn workspace @contentual/api test:integration
```

Expected: zero failures and zero skipped database tests.

- [ ] **Step 8: Commit integration coverage**

```bash
git add api/src/content-engine/programme-start-event.integration.test.ts \
  api/src/database/test-database-guard.ts
git commit -m "test(content-engine): prove programme event durability"
```

---

### Task 7: Document event operations and the deferred event boundary

**Files:**
- Modify: `docs/database.md`
- Create: `docs/content-engine-events.md`

**Interfaces:**
- Documents: outbox schema, event lifecycle, retry command/API boundary,
  stable programme-start ID, and ownership of the remaining events.

- [ ] **Step 1: Document the event lifecycle**

Include:

```text
fact transaction
  -> validate payload
  -> insert pending outbox row
commit
  -> claim with 60-second lease
  -> evaluator
  -> delivered OR pending with backoff
```

- [ ] **Step 2: Document local verification**

Use the existing disposable database:

```bash
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_api_test \
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual \
yarn workspace @contentual/api test:integration
```

State that the suite is destructive and guarded.

- [ ] **Step 3: Document the scope boundary**

List `programme.started` as wired. List the remaining eleven under their exact
domain owners. Explicitly state that `instagramConnected` is a questionnaire
mock and not an event source.

- [ ] **Step 4: Verify documentation formatting**

```bash
git diff --check -- docs/database.md docs/content-engine-events.md
```

Expected: no whitespace errors.

- [ ] **Step 5: Commit documentation**

```bash
git add docs/database.md docs/content-engine-events.md
git commit -m "docs(content-engine): describe event outbox operations"
```

---

### Task 8: Run full repository verification

**Files:**
- Modify only if verification exposes a defect in files owned by Tasks 1–7.

- [ ] **Step 1: Run vocabulary verification**

```bash
yarn workspace @contentual/content-engine-vocabulary test
yarn workspace @contentual/content-engine-vocabulary lint
```

- [ ] **Step 2: Run API unit verification**

```bash
yarn workspace @contentual/api test
yarn workspace @contentual/api lint
yarn workspace @contentual/api build
```

- [ ] **Step 3: Run disposable-database verification**

```bash
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_api_test \
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual \
yarn workspace @contentual/api test:integration
```

- [ ] **Step 4: Run full monorepo verification**

```bash
yarn lint
yarn build
```

- [ ] **Step 5: Verify forbidden and deferred sources**

```bash
rg -n "post\\.viral|engagement\\.week_threshold|community\\." api/src
rg -n "instagramConnected.*emit|platform\\.connected" \
  api/src/challenge-setup
```

Expected: no production emission call sites.

- [ ] **Step 6: Verify the only production event integration**

```bash
rg -n "eventEmitter\\.emit|programme\\.started" api/src \
  -g '*.ts' -g '!*.test.ts' -g '!*.integration.test.ts'
```

Expected: shared event infrastructure plus exactly one feature write-path call
in `ChallengeSetupService.beginProgramme()`.

- [ ] **Step 7: Review both ticket acceptance criteria**

Record:

- `86cav420u`: every acceptance criterion has direct test evidence.
- `86camqcuq`: typed contract is complete, `programme.started` is wired, and
  the remaining eleven are transferred to the new follow-up subtask.
- The parent remains open unless its acceptance criteria are formally narrowed.

---

### Task 9: Create the follow-up ClickUp ticket and close the implemented slice

**Systems:**
- ClickUp list: `901523823745`
- Parent: `86camqcuq`
- Existing child: `86cav420u`

**Produces:**
- One new child task under `86camqcuq`.
- Completion evidence on `86cav420u`.
- Honest status/evidence comment on `86camqcuq`.

- [ ] **Step 1: Create the remaining-events child task**

Create under parent `86camqcuq`:

```text
Title:
[Content Engine] Wire the remaining eleven v1 events from authoritative write paths

Description:
Implement only after each owning domain has a committed source-of-truth write.

Programmes & Tasks
- task.completed: userId, programmeId, taskId, contentType
- task.skipped: userId, programmeId, taskId, consecutiveSkipCount
- week.completed: userId, programmeId, weekIndex

Progression
- programme.completed: userId, programmeId
- programme.count_reached: userId, count

Gamification
- streak.reached: userId, streakLength
- streak.broken: userId, priorLength
- streak.resumed: userId
- level.changed: userId, newLevel, previousLevel

Instagram
- platform.connected: userId, platform
- follower.milestone: userId, tier, followerCount

For every event:
- emit inside the same transaction as the winning fact write;
- use a stable event ID;
- dispatch only after commit;
- emit nothing on validation failure, failed write, no-op, or lost race;
- prove first-write, replay, concurrency, rollback, and retry behavior;
- never use questionnaire mocks as production sources.
```

- [ ] **Step 2: Add child completion evidence**

Comment on `86cav420u` with:

- unit and integration test command results;
- migration down/up evidence;
- stable event ID format;
- confirmation that dispatch happens after commit;
- confirmation that failed dispatch stays pending.

- [ ] **Step 3: Mark `86cav420u` complete**

Resolve the list’s valid completed status, update only the child, and verify its
`date_closed` is populated.

- [ ] **Step 4: Update the parent honestly**

Comment on `86camqcuq` with:

- typed emitter/outbox contract completed;
- `programme.started` completed;
- link to the new remaining-events child;
- statement that the parent remains open under its current all-twelve
  acceptance criteria.

Move the parent from `code review` back to the list’s active/in-progress status
unless its description and acceptance criteria are formally narrowed first.

- [ ] **Step 5: Re-read all three ClickUp tasks**

Verify:

- new task has `parent = 86camqcuq`;
- `86cav420u` is closed;
- `86camqcuq` remains active and references the follow-up;
- no acceptance criterion was silently deleted.
