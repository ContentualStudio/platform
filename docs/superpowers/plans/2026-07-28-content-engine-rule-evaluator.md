# Content Engine Rule Evaluator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement ClickUp ticket `86cadfew8` so each durable Content Engine event selects and evaluates active mirrored rules, reserves qualifying firings, dispatches fresh effects independently, and records the run in PostHog.

**Architecture:** `ContentEventDispatcher` remains the post-commit, at-least-once delivery boundary and calls a new `RuleEvaluatorService` through the existing `CONTENT_EVENT_EVALUATOR` port. The evaluator reads `engine_rules` and allowlisted user attributes through app-Postgres-only services, uses the vocabulary package for validation/comparison, reserves through `FiringLedgerService`, and delegates fresh reservations to an effect dispatcher. Per-rule failures are captured and reported without rejecting the event; only failures that prevent the evaluation run itself from being established may reject `evaluate()`.

**Tech Stack:** NestJS, TypeScript, TypeORM/Postgres, `@contentual/content-engine-vocabulary`, Node test runner, `posthog-node`.

## Global Constraints

- Source ticket: [ClickUp `86cadfew8`](https://app.clickup.com/t/86cadfew8).
- Preserve post-commit delivery: the originating domain write and event outbox insert commit before evaluation; evaluator/effect errors must never roll them back.
- Preserve at-least-once event delivery and ledger lease semantics. Never run an effect unless `FiringLedgerService.reserve()` returns `fresh: true`.
- Read rules and user attributes only from app Postgres. Do not import CMS/Payload code, call the CMS, or write any mirror table.
- Use vocabulary exports for event names, condition sources, field types, operators, effect types, and dedupe scopes; do not restate closed-vocabulary tokens.
- A rule with zero conditions qualifies. Multiple conditions are ANDed.
- Process rules independently and deterministically in `sourceDocumentId` order.
- One malformed rule, invalid dedupe context, held/already-fired reservation, effect failure, or observability failure must not prevent later rules from being evaluated.
- `programmeId` for `once_per_user_per_programme` comes only from the validated event payload when that payload has a non-empty `programmeId`; do not derive it from effect parameters.
- Until product-owned persistence exists, resolve `subscription_status` and `is_founding_creator` as `null`. Do not add speculative columns or infer them from account age.
- Use Node `>=20.19.0` as required by the root package. The currently dirty worktree contains unrelated in-progress event-source work; preserve it and do not reset or rewrite it.
- Add no evaluator database migration: the rule mirror, event outbox, and firing ledger schemas already exist.

---

## File Structure

- Create `api/src/content-engine/engine-rule.ts`: runtime rule/effect/condition types and safe parsing of mirror rows.
- Create `api/src/content-engine/engine-rule.repository.ts`: read-only active-rule query against app Postgres.
- Create `api/src/content-engine/user-attribute.reader.ts`: batched app-Postgres resolver for the six allowlisted attributes.
- Create `api/src/content-engine/rule-condition-evaluator.ts`: pure AND condition evaluation using vocabulary metadata and comparison.
- Create `api/src/content-engine/effect-dispatcher.port.ts`: evaluator-to-effect-handler boundary, including the fresh ledger reservation.
- Create `api/src/content-engine/rule-evaluation-observer.port.ts`: evaluator observability boundary and event payload contract.
- Create `api/src/content-engine/posthog-rule-evaluation.observer.ts`: best-effort PostHog implementation.
- Create `api/src/content-engine/rule-evaluator.service.ts`: orchestration for selection, qualification, reservation, effect dispatch, and summaries.
- Create focused `*.test.ts` files beside each unit and one `rule-evaluator.integration.test.ts`.
- Modify `api/src/content-engine/content-engine.module.ts`: register the evaluator and replace `UnavailableContentEventEvaluator`.
- Create `api/src/config/content-engine-observability.config.ts` and modify `api/src/app.module.ts`: configure PostHog.
- Modify `api/package.json`, root `yarn.lock`, `api/.env.example`, and `docs/content-engine-events.md`.

## Task 1: Parse and read active mirror rules

**Files:**
- Create: `api/src/content-engine/engine-rule.ts`
- Create: `api/src/content-engine/engine-rule.test.ts`
- Create: `api/src/content-engine/engine-rule.repository.ts`
- Create: `api/src/content-engine/engine-rule.repository.test.ts`

**Interfaces:**
- Produces:

```ts
export interface RuntimeEngineRule {
  readonly id: string;
  readonly key: string;
  readonly triggerEvent: EventName;
  readonly conditions: readonly AuthoredCondition[];
  readonly effectType: EffectType;
  readonly effectParams: Readonly<Record<string, unknown>>;
  readonly dedupeScope: DedupeScope;
}

export type RuntimeRuleParseResult =
  | { readonly valid: true; readonly rule: RuntimeEngineRule }
  | { readonly valid: false; readonly ruleId: string; readonly reason: string };

export function parseRuntimeEngineRule(row: unknown): RuntimeRuleParseResult;

export interface SelectedRules {
  readonly valid: readonly RuntimeEngineRule[];
  readonly invalid: readonly Extract<RuntimeRuleParseResult, { valid: false }>[];
}

export class EngineRuleRepository {
  findActiveByTrigger(eventName: EventName): Promise<SelectedRules>;
}
```

- [ ] **Step 1: Write parser tests**

Cover a complete valid row, every invalid top-level vocabulary token, non-array `conditions`, malformed conditions, and non-object `effectParams`. Assert invalid input returns a reason and never throws.

```ts
test("parses an evaluator-shaped mirror row", () => {
  const result = parseRuntimeEngineRule(validRuleRow());
  assert.equal(result.valid, true);
  if (result.valid) assert.equal(result.rule.id, "rule-1");
});
```

- [ ] **Step 2: Run the parser test and verify it fails**

Run:

```bash
yarn workspace @contentual/api build:deps
node --require ts-node/register --test api/src/content-engine/engine-rule.test.ts
```

Expected: FAIL because `parseRuntimeEngineRule` does not exist.

- [ ] **Step 3: Implement the runtime parser**

Parse `sourceDocumentId`, `key`, `triggerEvent`, `effectType`, and `dedupeScope` with the vocabulary schemas. Validate every condition with `validateCondition(triggerEvent, condition)`. Keep effect parameters opaque for the effect dispatcher, but require a plain JSON object. Do not trust mirror data merely because CMS validated it earlier.

- [ ] **Step 4: Write repository tests**

Use a fake `EntityManager` and assert the exact query:

```sql
SELECT "sourceDocumentId", "key", "triggerEvent", "conditions",
       "effectType", "effectParams", "dedupeScope"
FROM "engine_rules"
WHERE "active" = true AND "triggerEvent" = $1
ORDER BY "sourceDocumentId" ASC
```

Assert `$1` is the emitted event name, valid and invalid rows are returned separately, and no SQL verb other than `SELECT` appears.

- [ ] **Step 5: Implement the read-only repository**

Inject `EntityManager`, execute the parameterized query, parse each row, and return `{ valid, invalid }`. Do not create an `engine_rules` entity because this service intentionally has read-only raw-SQL access to a CMS-owned mirror.

- [ ] **Step 6: Run focused tests**

```bash
node --require ts-node/register --test \
  api/src/content-engine/engine-rule.test.ts \
  api/src/content-engine/engine-rule.repository.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add api/src/content-engine/engine-rule.ts \
  api/src/content-engine/engine-rule.test.ts \
  api/src/content-engine/engine-rule.repository.ts \
  api/src/content-engine/engine-rule.repository.test.ts
git commit -m "feat(engine): read active mirrored rules"
```

## Task 2: Resolve allowlisted user attributes from app Postgres

**Files:**
- Create: `api/src/content-engine/user-attribute.reader.ts`
- Create: `api/src/content-engine/user-attribute.reader.test.ts`

**Interfaces:**
- Implements: `AppPostgresUserAttributeReader`
- Produces:

```ts
export class UserAttributeReader implements AppPostgresUserAttributeReader {
  preload(userId: string): Promise<void>;
  read<Name extends UserAttributeName>(
    userId: string,
    attribute: Name,
  ): Promise<UserAttributeValueByName[Name]>;
}

export class UserAttributeReaderFactory {
  forEvaluation(): AppPostgresUserAttributeReader;
}
```

- [ ] **Step 1: Write failing mapping and batching tests**

Assert one preload query returns:

- `user_profile."userType"` as `user_type`;
- `user_profile."experienceLevel"` as `experience_level`;
- count of `programme_task_progress` rows with `outcome = 'completed'` as `lifetime_task_completions`;
- count of `programme_completion` rows as `programmes_completed`;
- literal `NULL` for `subscription_status` and `is_founding_creator`.

Also assert repeated reads for one user reuse the preloaded row, unknown users return all-null values except counts return `0`, and a different user triggers a separate query.

- [ ] **Step 2: Run the test and verify it fails**

```bash
node --require ts-node/register --test \
  api/src/content-engine/user-attribute.reader.test.ts
```

Expected: FAIL because `UserAttributeReader` does not exist.

- [ ] **Step 3: Implement one-query preload with a per-instance cache**

Use one parameterized SQL statement with scalar count subqueries and a `LEFT JOIN` from the `"user"` table to `user_profile`. Store `Map<string, Promise<UserAttributeValueByName>>` so concurrent conditions for the same event share one query. Coerce Postgres count strings to finite numbers.

Implement `UserAttributeReaderFactory.forEvaluation()` to construct a reader with an empty cache for each evaluator run, sharing only the injected `EntityManager`. This prevents the Nest singleton from retaining user data indefinitely.

- [ ] **Step 4: Run the focused test**

```bash
node --require ts-node/register --test \
  api/src/content-engine/user-attribute.reader.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add api/src/content-engine/user-attribute.reader.ts \
  api/src/content-engine/user-attribute.reader.test.ts
git commit -m "feat(engine): resolve rule user attributes"
```

## Task 3: Evaluate conditions as a pure unit

**Files:**
- Create: `api/src/content-engine/rule-condition-evaluator.ts`
- Create: `api/src/content-engine/rule-condition-evaluator.test.ts`

**Interfaces:**
- Consumes: `RuntimeEngineRule`, `ContentEvent`, `AppPostgresUserAttributeReader`.
- Produces:

```ts
export type RuleQualification =
  | { readonly qualifies: true }
  | {
      readonly qualifies: false;
      readonly reason: "condition_not_met" | "invalid_condition";
      readonly conditionIndex: number;
      readonly detail?: string;
    };

export async function qualifiesRule(
  rule: RuntimeEngineRule,
  event: ContentEvent,
  reader: AppPostgresUserAttributeReader,
): Promise<RuleQualification>;
```

- [ ] **Step 1: Write the condition matrix**

Test:

- no conditions qualifies;
- all matching event conditions qualifies;
- first non-match returns `condition_not_met`;
- conditions are ANDed and later conditions are not read after a failure;
- user conditions call `resolveUserAttribute`;
- missing/null actual values do not match;
- invalid runtime comparison returns `invalid_condition`;
- event fields come only from `event.payload`, never from the envelope or user row.

- [ ] **Step 2: Run the test and verify it fails**

```bash
node --require ts-node/register --test \
  api/src/content-engine/rule-condition-evaluator.test.ts
```

Expected: FAIL because `qualifiesRule` does not exist.

- [ ] **Step 3: Implement qualification**

For each condition, obtain its field type from `contentEngineCatalogue.events[event.eventName].fields` or `contentEngineCatalogue.userAttributes`; resolve the actual value from the payload or `resolveUserAttribute`; then call `compareConditionValue`. Return on the first invalid or non-matching comparison.

- [ ] **Step 4: Run the focused test**

```bash
node --require ts-node/register --test \
  api/src/content-engine/rule-condition-evaluator.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add api/src/content-engine/rule-condition-evaluator.ts \
  api/src/content-engine/rule-condition-evaluator.test.ts
git commit -m "feat(engine): evaluate mirrored rule conditions"
```

## Task 4: Define effect dispatch and PostHog observation boundaries

**Files:**
- Create: `api/src/content-engine/effect-dispatcher.port.ts`
- Create: `api/src/content-engine/rule-evaluation-observer.port.ts`
- Create: `api/src/content-engine/posthog-rule-evaluation.observer.ts`
- Create: `api/src/content-engine/posthog-rule-evaluation.observer.test.ts`
- Create: `api/src/config/content-engine-observability.config.ts`
- Create: `api/src/config/content-engine-observability.config.test.ts`
- Modify: `api/src/app.module.ts`
- Modify: `api/package.json`
- Modify: `api/.env.example`
- Modify: `yarn.lock`

**Interfaces:**
- Produces:

```ts
export interface EffectDispatchInput {
  readonly rule: RuntimeEngineRule;
  readonly event: ContentEvent;
  readonly reservation: Extract<Reservation, { fresh: true }>;
}

export interface ContentEngineEffectDispatcher {
  dispatch(input: EffectDispatchInput): Promise<void>;
}

export const CONTENT_ENGINE_EFFECT_DISPATCHER =
  Symbol("CONTENT_ENGINE_EFFECT_DISPATCHER");

export interface RuleEvaluationObservation {
  readonly eventId: string;
  readonly eventName: EventName;
  readonly userId: string;
  readonly consideredRuleIds: readonly string[];
  readonly qualifiedRuleIds: readonly string[];
  readonly firedRuleIds: readonly string[];
  readonly skipped: ReadonlyArray<{ ruleId: string; reason: string }>;
  readonly failed: ReadonlyArray<{ ruleId: string; stage: string; error: string }>;
}

export interface RuleEvaluationObserver {
  record(summary: RuleEvaluationObservation): Promise<void>;
  recordRuleError(input: {
    eventId: string;
    eventName: EventName;
    userId: string;
    ruleId: string;
    stage: "parse" | "condition" | "reserve" | "effect";
    error: string;
  }): Promise<void>;
}
```

- [ ] **Step 1: Add `posthog-node` and configuration tests**

```bash
yarn workspace @contentual/api add posthog-node
```

Config keys:

```env
POSTHOG_API_KEY=
POSTHOG_HOST=https://us.i.posthog.com
```

An empty key disables network capture without disabling the evaluator.

- [ ] **Step 2: Write observer tests**

Fake the PostHog client. Assert `record()` captures `content_engine_evaluation` with `distinctId = userId` and all rule-id arrays/counts; `recordRuleError()` captures `content_engine_rule_error`; disabled configuration is a no-op; and a client exception is caught and logged rather than propagated.

- [ ] **Step 3: Implement the best-effort observer**

Instantiate `PostHog` only when the API key is configured. Keep event properties free of full rule bodies, condition values, and event payloads to avoid leaking authored or user data. Add `contentEngineObservabilityConfig` to `ConfigModule.forRoot({ load: [...] })`.

- [ ] **Step 4: Run focused tests**

```bash
node --require ts-node/register --test \
  api/src/config/content-engine-observability.config.test.ts \
  api/src/content-engine/posthog-rule-evaluation.observer.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add api/package.json yarn.lock api/.env.example api/src/app.module.ts \
  api/src/config/content-engine-observability.config.ts \
  api/src/config/content-engine-observability.config.test.ts \
  api/src/content-engine/effect-dispatcher.port.ts \
  api/src/content-engine/rule-evaluation-observer.port.ts \
  api/src/content-engine/posthog-rule-evaluation.observer.ts \
  api/src/content-engine/posthog-rule-evaluation.observer.test.ts
git commit -m "feat(engine): observe rule evaluations in PostHog"
```

## Task 5: Orchestrate independent rule evaluation

**Files:**
- Create: `api/src/content-engine/rule-evaluator.service.ts`
- Create: `api/src/content-engine/rule-evaluator.service.test.ts`

**Interfaces:**
- Implements: `ContentEventEvaluator.evaluate(event: ContentEvent): Promise<void>`.
- Consumes: `EngineRuleRepository`, per-run `UserAttributeReader`, `FiringLedgerService`, `ContentEngineEffectDispatcher`, `RuleEvaluationObserver`.

- [ ] **Step 1: Write orchestration tests**

Build fakes that record call order and cover:

1. zero selected rules records an empty evaluation and performs no attribute, ledger, or effect work;
2. only active matching rules returned by the repository are considered;
3. a condition-free rule reserves before dispatch;
4. a non-qualifying rule does not reserve;
5. `programmeId` is extracted from event payload when present;
6. `fresh: false` skips dispatch and records the ledger reason;
7. several qualifying rules reserve and dispatch independently in source-id order;
8. an invalid mirror row is reported and later valid rows still run;
9. condition, reserve, effect, and observer failures are isolated per rule/run;
10. an effect error leaves the reservation unmarked so ledger lease retry rules remain in force;
11. the final summary names considered, qualified, fired, skipped, and failed rules;
12. replaying the same event relies on the ledger and does not redispatch an already-fired rule.

The effect dispatcher fake must explicitly complete successful reservations through `ledger.markFired(...)`; the evaluator itself must not mark a reservation fired because transactional/idempotent completion belongs to each effect handler.

- [ ] **Step 2: Run the test and verify it fails**

```bash
node --require ts-node/register --test \
  api/src/content-engine/rule-evaluator.service.test.ts
```

Expected: FAIL because `RuleEvaluatorService` does not exist.

- [ ] **Step 3: Implement `evaluate()`**

Algorithm:

```ts
const selected = await rules.findActiveByTrigger(event.eventName);
const reader = userAttributes.forEvaluation();

for (const invalid of selected.invalid) {
  report parse failure and continue;
}

for (const rule of selected.valid) {
  try qualification;
  if not qualified, record skip and continue;

  try ledger.reserve({
    ruleId: rule.id,
    userId: event.userId,
    dedupeScope: rule.dedupeScope,
    programmeId: programmeIdFrom(event.payload),
    eventId: event.id,
  });

  if not fresh, record skip and continue;

  try effectDispatcher.dispatch({ rule, event, reservation });
  on success add rule.id to firedRuleIds;
  on error report effect failure and continue;
}

best-effort record final evaluation summary;
```

Use a helper that returns `string | null` for `programmeId` only when the payload owns that property and it is a non-empty string. Catch errors at each per-rule stage, convert unknown errors with a single `errorMessage()` helper, and never include secrets/payloads in observation data.

- [ ] **Step 4: Run the focused test**

```bash
node --require ts-node/register --test \
  api/src/content-engine/rule-evaluator.service.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add api/src/content-engine/rule-evaluator.service.ts \
  api/src/content-engine/rule-evaluator.service.test.ts
git commit -m "feat(engine): orchestrate rule evaluation"
```

## Task 6: Bind the evaluator and integrate real effect handlers

**Files:**
- Modify: `api/src/content-engine/content-engine.module.ts`
- Modify: `api/src/content-engine/event-evaluator.port.ts`
- Delete: `api/src/content-engine/unavailable-event-evaluator.ts`
- Create: `api/src/content-engine/rule-evaluator.integration.test.ts`
- Modify the effect-handler module/provider delivered by the effect-handler dependency ticket.

**Interfaces:**
- Rebind `CONTENT_EVENT_EVALUATOR` to `RuleEvaluatorService`.
- Bind `CONTENT_ENGINE_EFFECT_DISPATCHER` to the dependency ticket's real five-effect dispatcher.

- [ ] **Step 1: Confirm the dependency contract before editing**

Locate the effect dispatcher:

```bash
rg -n "dispatch.*effect|EffectDispatcher|CONTENT_ENGINE_EFFECT" api/src
```

It must accept the rule, event context, and fresh `{ ledgerId, leaseToken, attempt }` reservation. Every successful handler must complete the reservation according to `FiringLedgerService` documentation. If the dependency is not present, stop here: do not bind a no-op dispatcher and do not mark pending events delivered without effects.

- [ ] **Step 2: Write the database-backed integration test**

With a test Postgres database:

- insert inactive, wrong-trigger, qualifying, and non-qualifying `engine_rules`;
- dispatch a persisted pending `content_engine_events` row through `ContentEventDispatcher`;
- assert only the qualifying active/matching rule reaches the real/fake boundary;
- assert a ledger row is reserved before dispatch and completed by the handler;
- assert the outbox row becomes `delivered`;
- make one handler throw and assert a later rule still fires and the outbox event is still delivered;
- assert only `SELECT` was used against `engine_rules`;
- assert the summary observer contains all considered/fired IDs.

- [ ] **Step 3: Run the integration test and verify it fails**

```bash
yarn workspace @contentual/api test:integration
```

Expected: the new evaluator integration test fails while the unavailable evaluator is still bound.

- [ ] **Step 4: Wire Nest providers**

Register `EngineRuleRepository`, the user-attribute reader factory, `RuleEvaluatorService`, and `PostHogRuleEvaluationObserver`. Replace:

```ts
{
  provide: CONTENT_EVENT_EVALUATOR,
  useExisting: UnavailableContentEventEvaluator,
}
```

with:

```ts
{
  provide: CONTENT_EVENT_EVALUATOR,
  useExisting: RuleEvaluatorService,
}
```

Bind the effect-dispatch token to the real dispatcher and remove the unavailable provider/file.

- [ ] **Step 5: Run integration tests**

```bash
yarn workspace @contentual/api test:integration
```

Expected: PASS, including existing programme/task/progression/Instagram event delivery tests.

- [ ] **Step 6: Commit**

```bash
git add api/src/content-engine
git commit -m "feat(engine): activate the rule evaluator"
```

## Task 7: Document and verify the complete evaluator

**Files:**
- Modify: `docs/content-engine-events.md`

- [ ] **Step 1: Update runtime documentation**

Replace “The evaluator is not implemented yet” with:

- active matching rule selection from app Postgres;
- condition source and AND behavior;
- user-attribute source mapping, including the two current `null` attributes;
- ledger reservation and effect-handler completion ownership;
- per-rule error isolation;
- PostHog event names/properties;
- confirmation that Payload is absent from the hot path;
- operational note that previously pending events can be retried with `dispatchPending()`.

- [ ] **Step 2: Run all relevant unit tests**

```bash
yarn workspace @contentual/content-engine-vocabulary test
yarn workspace @contentual/api test
```

Expected: PASS.

- [ ] **Step 3: Run all API integration tests serially**

```bash
yarn workspace @contentual/api test:integration
```

Expected: PASS against the guarded test database.

- [ ] **Step 4: Run static verification**

```bash
yarn workspace @contentual/api lint
yarn workspace @contentual/api build
rg -n "payload|@payloadcms|cms/" api/src/content-engine
```

Expected: lint/build PASS; the final search returns no runtime Payload/CMS imports or URLs.

- [ ] **Step 5: Review acceptance-criteria evidence**

Map tests to each ClickUp criterion:

- selection/no rules: repository and orchestration tests;
- AND/condition-free: pure condition tests;
- reserve-before-effect/fresh-only: orchestration and integration tests;
- independent rules/errors: orchestration and integration tests;
- app-Postgres-only: repository/reader SQL tests and import scan;
- effect errors do not roll back writes: existing outbox tests plus new integration test;
- PostHog considered/fired detail: observer and orchestration tests.

- [ ] **Step 6: Commit**

```bash
git add docs/content-engine-events.md
git commit -m "docs(engine): explain rule evaluation runtime"
```

## Handoff Notes for Claude

- Read `api/src/content-engine/firing-ledger.service.ts` before implementing effect dispatch. Its lease fencing and completion contract is authoritative.
- Read `docs/content-engine-events.md` before changing dispatcher behavior. The ClickUp phrase “same request” does not mean “inside the domain transaction”; the existing code deliberately dispatches after commit.
- Do not change `ContentEventDispatcher` to swallow a top-level evaluator infrastructure failure. Per-rule failures are swallowed inside the evaluator, while an inability to select rules should leave the outbox event pending and retryable.
- The effect-handler dependency is a hard activation gate. A no-op fallback would silently mark outbox events delivered and lose intended effects.
- Keep PostHog best-effort. Analytics downtime must not become event-delivery downtime.
