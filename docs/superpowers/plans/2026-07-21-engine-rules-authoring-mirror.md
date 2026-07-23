# Content Engine Rule Authoring and Mirror Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace free-form Payload engine rules with validated dropdown-driven v1 authoring and project published active or inactive rules plus their target catalogues into typed app-Postgres mirror tables.

**Architecture:** The shared vocabulary package remains canonical. Payload stores normalized condition records and native relationship-backed effect parameters, with a custom client component only for dependent condition controls. Pure server-side validation gates publication. Existing durable sync jobs project evaluator-shaped rows into typed mirror tables, and the existing per-collection backfill uses the same projections for drift recovery.

**Tech Stack:** TypeScript 6, Payload CMS 3.86, React 19, Zod 4, PostgreSQL, TypeORM migrations, Node test runner, tsx, Yarn workspaces

## Global constraints

- Implement ClickUp ticket `86camqcva` against the closed vocabulary from `@contentual/content-engine-vocabulary`; do not restate vocabulary tokens in CMS code.
- Persist published inactive rules with `active = false`. Remove only draft, unpublished, or deleted rules from the mirror.
- Conditions are flat AND-only in v1.
- `grant_call` remains a known vocabulary token but cannot be published.
- Use Payload relationships for programme, badge, and call-type targets; normalize relationships to source-document IDs in the mirror.
- Keep incomplete drafts saveable, but require the full rule to validate before publication.
- Do not implement the evaluator or effect handlers in this ticket.
- Do not edit the already-applied `1784540000000-ContentMirrors.ts` migration; add a forward migration.
- Preserve unrelated firing-ledger work already present in the worktree.
- Write each test first and observe the expected failure before implementing its production change.

---

### Task 1: Expose authoring-safe vocabulary queries

**Files:**
- Create: `packages/content-engine-vocabulary/src/authoring.test.ts`
- Create: `packages/content-engine-vocabulary/src/authoring.ts`
- Modify: `packages/content-engine-vocabulary/src/index.ts`

**Interfaces:**

```ts
export interface RuleFieldOption {
  source: ConditionSource;
  field: string;
  type: FieldType;
}

export function fieldsForEvent(event: EventName): readonly RuleFieldOption[];
export function operatorsForFieldType(type: FieldType): readonly Operator[];
export const authorableEffectTypes: readonly EffectType[];
```

- [ ] Write tests proving that `fieldsForEvent` returns only the selected event's payload fields plus all six user attributes, with source and type metadata.
- [ ] Write tests proving number fields allow `eq`, `neq`, `in`, `gte`, and `lte`, while string/Boolean fields exclude ordering operators.
- [ ] Write a test proving `authorableEffectTypes` contains the five supported effects and excludes only `grant_call`.
- [ ] Run `yarn workspace @contentual/content-engine-vocabulary test` and observe the missing-export failures.
- [ ] Implement the helpers entirely from `contentEngineCatalogue` and existing tuples; do not introduce a second token list.
- [ ] Export the helpers from `src/index.ts` and rerun the package tests successfully.
- [ ] Run `yarn workspace @contentual/content-engine-vocabulary lint` to preserve ownership and consumer checks.

### Task 2: Add the CMS workspace dependency and pure rule model

**Files:**
- Modify: `cms/package.json`
- Modify: `yarn.lock`
- Create: `cms/src/content-engine/rule-authoring.test.ts`
- Create: `cms/src/content-engine/rule-authoring.ts`

**Interfaces:**

```ts
export interface AuthoredEngineRule {
  triggerEvent: unknown;
  conditions: unknown;
  effectType: unknown;
  programme?: unknown;
  badge?: unknown;
  callType?: unknown;
  message?: unknown;
  dedupeScope: unknown;
  active?: unknown;
}

export type NormalizedEffectParams =
  | { programmeSourceId: string }
  | { badgeSourceId: string }
  | { callTypeSourceId: string }
  | { message: string };

export function validateRuleForPublish(input: AuthoredEngineRule):
  | { valid: true; rule: NormalizedEngineRule }
  | { valid: false; errors: readonly string[] };
```

- [ ] Add `@contentual/content-engine-vocabulary: "workspace:*"` to CMS dependencies and run `yarn install`.
- [ ] Write tests for valid event-field and user-field conditions, including scalar string/number/Boolean values and typed `in` arrays.
- [ ] Write tests rejecting unknown triggers, cross-event fields, invalid operators, wrong scalar/list types, and unknown dedupe scopes.
- [ ] Write one valid and one missing/invalid-parameter test for each supported effect: programme suggest/unlock, badge award, call prompt, and message.
- [ ] Write a test asserting the exact `grant_call is not available in v1` publication error.
- [ ] Write relationship-normalization tests for raw string/number IDs and populated `{ id }` values.
- [ ] Run `yarn workspace @contentual/cms test` and observe the missing-module failure.
- [ ] Implement one pure validator that delegates condition semantics and token parsing to the vocabulary package, trims messages, and returns evaluator-shaped normalized data without throwing.
- [ ] Rerun the CMS tests successfully.

### Task 3: Define badge and call-type Payload catalogues

**Files:**
- Create: `cms/src/collections/EngineBadges.ts`
- Create: `cms/src/collections/EngineCallTypes.ts`
- Create: `cms/src/collections/engine-catalogues.test.ts`
- Modify: `cms/src/payload.config.ts`

**Collection contract:**

```ts
fields: [
  { name: "name", type: "text", required: true },
  { name: "key", type: "text", required: true, unique: true, index: true, access: { update: () => false } },
  { name: "description", type: "textarea" },
  { name: "active", type: "checkbox", required: true, defaultValue: true },
]
```

- [ ] Write config-level tests proving both collections have drafts, immutable unique keys, active flags, and the correct content-sync hooks.
- [ ] Run the focused test and observe the missing collection failures.
- [ ] Implement `engine-badges` and `engine-call-types` with the shared field contract and `contentSyncHooks`.
- [ ] Register both collections in `payload.config.ts` before `EngineRules`, so relationship targets are known when the config builds.
- [ ] Rerun the focused tests successfully.

### Task 4: Replace the placeholder Engine Rules schema and gate publication

**Files:**
- Create: `cms/src/collections/EngineRules.test.ts`
- Modify: `cms/src/collections/EngineRules.ts`
- Create: `cms/src/content-engine/rule-publish-hook.test.ts`
- Create: `cms/src/content-engine/rule-publish-hook.ts`

**Stored fields:**

```ts
triggerEvent: EventName;
conditions: Array<{ source: ConditionSource; field: string; operator: Operator; value: unknown }>;
effectType: EffectType;
programme?: PayloadRelationship;
badge?: PayloadRelationship;
callType?: PayloadRelationship;
message?: string;
dedupeScope: DedupeScope;
active: boolean;
```

- [ ] Write collection-config tests asserting that the old `rules` JSON field is gone; trigger/effect/dedupe are selects sourced from the vocabulary; conditions uses the custom component; effect parameters are conditionally displayed; and relationships point to `programmes`, `engine-badges`, and `engine-call-types`.
- [ ] Write hook tests proving incomplete drafts remain saveable, complete valid rules publish, invalid publish attempts throw a Payload validation error, and partial updates merge with `originalDoc` before validation.
- [ ] Run the focused tests and observe failures against the placeholder collection.
- [ ] Implement `validateEngineRuleBeforePublish` as a thin Payload `beforeValidate` hook around `validateRuleForPublish`. Validate only when the merged target `_status` is `published`.
- [ ] Populate all select options by mapping imported vocabulary tuples. Filter relationship options to published active documents.
- [ ] Add `active` with `defaultValue: false`, retain Payload drafts/autosave, combine the validation hook with existing content-sync hooks, and retain `name`, immutable `key`, and `description`.
- [ ] Rerun focused and full CMS unit tests successfully.

### Task 5: Build the dependent conditions editor

**Files:**
- Create: `cms/src/components/RuleConditionsField/condition-editor.test.ts`
- Create: `cms/src/components/RuleConditionsField/condition-editor.ts`
- Create: `cms/src/components/RuleConditionsField/index.tsx`
- Create: `cms/src/components/RuleConditionsField/index.scss`
- Modify: `cms/src/collections/EngineRules.ts`
- Generate: `cms/src/app/(payload)/admin/importMap.js`

**Client behavior:**

- Read `triggerEvent` with `useFormFields` and the `conditions` value with `useField` from `@payloadcms/ui`.
- Render repeatable rows with a grouped field dropdown, an operator dropdown filtered by the selected field type, and a typed value editor.
- Encode field dropdown choices with their source so event and user fields cannot become ambiguous, while storing normalized `{ source, field }` properties.
- Reset `operator` and `value` when a field changes; reset `value` when an operator changes cardinality.
- Use number inputs for numbers, an explicit true/false select for Booleans, text inputs for strings, and repeatable typed entries for `in`; do not comma-split server data.

- [ ] Write pure helper tests for field option grouping, selected-field lookup, operator filtering, row resets, typed scalar updates, typed list updates, add/remove, and trigger changes that invalidate an existing event field.
- [ ] Run the focused test and observe the missing-helper failure.
- [ ] Implement the pure editor state helpers without React or browser dependencies and rerun the helper tests.
- [ ] Implement the client field component using Payload's `useField` and narrow `useFormFields` subscriptions. Include accessible labels, row-level errors, add/remove controls, and an empty state.
- [ ] Point `conditions.admin.components.Field` at the component path and keep server field validation enabled.
- [ ] Run `yarn workspace @contentual/cms generate:importmap` and inspect the generated import for the new component.
- [ ] Run `yarn workspace @contentual/cms lint` and `yarn workspace @contentual/cms build` to catch client/server boundary and Payload component-prop errors.

### Task 6: Add Payload schema migrations and generated types

**Files:**
- Create: `cms/src/migrations/20260721_120000_engine_rule_authoring.ts`
- Create: `cms/src/migrations/20260721_120000_engine_rule_authoring.json`
- Modify: `cms/src/migrations/index.ts`
- Generate: `cms/src/payload-types.ts`

- [ ] Run `yarn workspace @contentual/cms migrate:create engine_rule_authoring` with the configured schema environment and inspect the generated SQL before accepting it.
- [ ] Ensure the migration creates both catalogue collections and versions tables, replaces the Engine Rules JSON shape with the typed fields/relationships, and preserves existing rule identity columns.
- [ ] If existing placeholder rule rows can contain data, add an explicit precondition that blocks migration with a clear message rather than silently discarding authored JSON; otherwise document that the placeholder table is empty and allow the generated drop.
- [ ] Run `yarn workspace @contentual/cms generate:types` and verify the generated `EngineRule`, `EngineBadge`, and `EngineCallType` types match the collection contracts.
- [ ] Apply the CMS migration to a disposable/local CMS database, then run it down and up again if the generated migration supports reversal.
- [ ] Rerun CMS tests and build.

### Task 7: Add typed rule and catalogue mirror projections

**Files:**
- Modify: `cms/src/content-sync/mappings.ts`
- Modify: `cms/src/content-sync/mappings.test.ts`
- Modify: `cms/src/content-sync/sync.ts`
- Modify: `cms/src/content-sync/sync.integration.test.ts`

**Projection contract:**

```ts
engine_rules: {
  key: string;
  name: string;
  description: string | null;
  triggerEvent: EventName;
  conditions: NormalizedCondition[];
  effectType: EffectType;
  effectParams: NormalizedEffectParams;
  dedupeScope: DedupeScope;
  active: boolean;
}

engine_badges | engine_call_types: {
  key: string;
  name: string;
  description: string | null;
  active: boolean;
}
```

- [ ] Extend `MirrorColumnKind` with `boolean` and first write binding/projection tests showing false is preserved rather than converted to null or text.
- [ ] Add `engine-badges` and `engine-call-types` to `syncedCollections`, then write exact projection tests for both.
- [ ] Replace the placeholder Engine Rules projection test with all five effect shapes, normalized relationship IDs, conditions, dedupe scope, and active true/false.
- [ ] Run mappings tests and observe failures against the current generic JSON projection.
- [ ] Implement the three mappings. Reuse the pure publication validator/normalizer for Engine Rules so CMS publication and mirror projection cannot disagree.
- [ ] Add sync integration tests proving published inactive rules are upserted, unpublishing removes a row, and an Engine Rules backfill returns the same rows as incremental reconciliation.
- [ ] Do not add an `active` filter to `reconcileDocument` or `backfillCollection`; the ticket requires inactive rules in the mirror.
- [ ] Rerun CMS unit tests. Leave database-backed integration tests pending until Task 9 applies the app migration.

### Task 8: Add the forward app-mirror migration

**Files:**
- Create: `api/src/database/migrations/1784680000000-EngineRuleAuthoringMirror.ts`

**Migration changes:**

- Alter `engine_rules`: drop `rules`; add `triggerEvent`, `conditions`, `effectType`, `effectParams`, `dedupeScope`, and `active`.
- Add index `IDX_engine_rules_trigger_active` on `("triggerEvent", "active")`.
- Create `engine_badges` and `engine_call_types` with the shared mirror envelope, unique `key`, and `active`.
- Revoke public access and grant writer/read-only privileges to `content_mirror_writer` and `content_mirror_reader` respectively.
- Add both tables to the migration's down path and restore the placeholder Engine Rules column on down.

- [ ] Before writing SQL, query a local/applicable development database for placeholder `engine_rules` row count. If non-zero, stop and define a data migration instead of dropping `rules` blindly.
- [ ] Write the forward migration without modifying the original mirror migration.
- [ ] Run the API migration command against a disposable/local app database.
- [ ] Inspect `information_schema.columns`, `pg_indexes`, and table grants to verify schema, index, primary keys, and role separation.
- [ ] Run the down migration once in the disposable database and then reapply up to prove reversibility.

### Task 9: Prove mirror SQL, backfill parity, and permissions

**Files:**
- Modify: `cms/src/content-sync/app-mirror.integration.test.ts`
- Modify: `cms/src/content-sync/sync.integration.test.ts`

- [ ] Extend test cleanup to truncate `engine_rules`, `engine_badges`, `engine_call_types`, and sync events.
- [ ] Write a database-backed test that round-trips normalized conditions and each effect-parameter JSON shape through `engine_rules`.
- [ ] Write a test proving an inactive rule remains present with `active = false` and is returned only when an evaluator-style query filters appropriately.
- [ ] Write catalogue publish/update/delete tests for both new mirror tables.
- [ ] Write incremental-versus-backfill parity tests that compare all non-envelope rule columns after both paths.
- [ ] Write permission checks using the configured mirror reader and writer credentials: the reader can select but cannot insert/update/delete, while the writer can perform sync operations.
- [ ] Run `APP_MIRROR_DATABASE_URL=... yarn workspace @contentual/cms test` and observe all database-backed tests pass.

### Task 10: Document operations and verify the full ticket

**Files:**
- Modify: `docs/cms.md`
- Modify only if verification finds defects in files from Tasks 1–9.

- [ ] Document how to author and publish a rule, the distinction between published and active, and why inactive rules remain mirrored.
- [ ] Document creation of badge/call-type catalogue entries and the recommended full-resync order: programmes, engine badges, engine call types, then engine rules.
- [ ] Document the authenticated backfill calls for `engine-badges`, `engine-call-types`, and `engine-rules`, plus where to inspect failed Payload jobs and `content_mirror_sync_events`.
- [ ] Run `yarn workspace @contentual/content-engine-vocabulary test`.
- [ ] Run `yarn workspace @contentual/content-engine-vocabulary lint`.
- [ ] Run `yarn workspace @contentual/cms test` with the app mirror database configured.
- [ ] Run `yarn workspace @contentual/cms lint`.
- [ ] Run `yarn workspace @contentual/cms build`.
- [ ] Run `yarn workspace @contentual/api test`.
- [ ] Run `yarn workspace @contentual/api lint`.
- [ ] Run `yarn workspace @contentual/api build`.
- [ ] Run the root `yarn lint` and `yarn build`.
- [ ] Run `rg -n "payload|PAYLOAD" api/src/content-engine api/package.json` and verify this work introduces no app-runtime dependency on Payload.
- [ ] Review the final diff against every acceptance criterion in ClickUp ticket `86camqcva`.
- [ ] Record the two intentionally deferred consumer checks in the handoff: evaluator-only `active = true` reads and runtime effect-target validation are implemented by their owning tickets, not this one.
