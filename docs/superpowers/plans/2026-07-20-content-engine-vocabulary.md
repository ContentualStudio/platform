# Content Engine Vocabulary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the closed, typed v1 Content Engine vocabulary as a reusable workspace package without changing the Payload authoring UI.

**Architecture:** A framework-neutral TypeScript package owns all tokens, Zod event schemas, field metadata, comparison behavior, validation, and the typed app-Postgres user-attribute resolver boundary. API, evaluator, matcher, sync validation, and CMS UI integrations remain consumers rather than alternative sources of vocabulary.

**Tech Stack:** TypeScript, Zod 4, Node test runner, tsx, Yarn workspaces

## Global Constraints

- Preserve the twelve event names, five operators, six effect tokens, and three dedupe scopes exactly as written in ClickUp ticket `86cadfev6`.
- `grant_call` is present but rejected at author time.
- The user-attribute allowlist contains exactly six entries.
- Do not import the package from CMS in this ticket.
- Do not introduce Drizzle; this repository uses TypeORM and Payload Postgres.
- Tests must be written and observed failing before production implementation.

---

### Task 1: Workspace package and closed catalogue

**Files:**
- Create: `packages/content-engine-vocabulary/package.json`
- Create: `packages/content-engine-vocabulary/tsconfig.json`
- Create: `packages/content-engine-vocabulary/src/catalogue.test.ts`
- Create: `packages/content-engine-vocabulary/src/catalogue.ts`
- Create: `packages/content-engine-vocabulary/src/index.ts`
- Modify: `package.json`
- Modify: `yarn.lock`

**Interfaces:**
- Produces exact token tuples, Zod enums, event payload schemas, event field metadata, effect authoring metadata, and `contentEngineCatalogue`.

- [x] Write catalogue tests asserting exact tokens, all twelve strict event schemas, and effect flags.
- [x] Run the package tests and observe the missing-module failure.
- [x] Implement the package manifest, compiler config, catalogue, and public exports.
- [x] Install workspace dependencies and run the catalogue tests successfully.

### Task 2: Comparison and condition validation

**Files:**
- Create: `packages/content-engine-vocabulary/src/comparison.test.ts`
- Create: `packages/content-engine-vocabulary/src/comparison.ts`
- Create: `packages/content-engine-vocabulary/src/conditions.test.ts`
- Create: `packages/content-engine-vocabulary/src/conditions.ts`
- Modify: `packages/content-engine-vocabulary/src/index.ts`

**Interfaces:**
- Consumes catalogue field types and operator tokens.
- Produces `compareConditionValue` and `validateCondition`, both returning discriminated result objects without throwing for authored invalid input.

- [x] Write comparison tests for `eq`, `neq`, `in`, `gte`, `lte`, missing actual values, and invalid type/operator combinations.
- [x] Run tests and observe missing-module failures.
- [x] Implement the minimum comparison primitive and run tests successfully.
- [x] Write condition tests for valid event/user fields, cross-event rejection, unknown fields, and invalid values.
- [x] Run tests and observe missing-module failures.
- [x] Implement condition validation and run tests successfully.

### Task 3: Typed user-attribute resolver boundary

**Files:**
- Create: `packages/content-engine-vocabulary/src/user-attributes.test.ts`
- Create: `packages/content-engine-vocabulary/src/user-attributes.ts`
- Modify: `packages/content-engine-vocabulary/src/index.ts`

**Interfaces:**
- Consumes the exact six user-attribute keys and types.
- Produces `AppPostgresUserAttributeReader`, `userAttributeDefinitions`, and `resolveUserAttribute`.

- [x] Write tests proving the exact six-key map and resolver delegation to the app-Postgres reader.
- [x] Run tests and observe the missing-module failure.
- [x] Implement the resolver map and lookup helper.
- [x] Run the package tests successfully.

### Task 4: Full verification

**Files:**
- Modify only if verification exposes a defect.

- [x] Run the vocabulary package tests.
- [x] Run the vocabulary package build.
- [x] Run the root build to detect workspace regressions.
- [x] Run the root lint command.
- [x] Review the diff against every ticket acceptance criterion and document deferred consumer/UI work explicitly.

### Task 5: Vocabulary ownership and consumption proof

**Files:**
- Create: `packages/content-engine-vocabulary/scripts/check-vocabulary-ownership.ts`
- Create: `packages/content-engine-vocabulary/src/ownership.test.ts`
- Create: `packages/content-engine-vocabulary/test/consumer.ts`
- Create: `packages/content-engine-vocabulary/tsconfig.consumer.json`
- Create: `packages/content-engine-vocabulary/tsconfig.tools.json`
- Modify: `packages/content-engine-vocabulary/package.json`

- [x] Write and fail a test that detects a vocabulary token redefined outside the package.
- [x] Implement an AST-based ownership check and run it across API, CMS, and web sources.
- [x] Write and fail a standalone consumer compile test against the package name.
- [x] Export the public catalogue type and make the consumer compile successfully.
- [x] Wire both checks into repository linting.
