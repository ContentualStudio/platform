# Stage 2 Challenge Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Stage 2 challenge setup satisfy all ticket-owned acceptance criteria in ClickUp `86cadfeup` while retaining replaceable mock programme and Instagram integrations.

**Architecture:** Partial endpoints persist resumable answers only. A dedicated finalization endpoint validates the complete authenticated user's Stage 1/Stage 2 state, invokes the mock matcher with combined inputs, and transactionally records completion plus one assignment. Client components enforce and explain UI constraints while the API remains authoritative.

**Tech Stack:** NestJS, TypeORM, Zod, Next.js App Router, React, Zustand, TanStack Query, Node test runner.

## Global Constraints

- Focus-platform selection has a hard maximum of two on web and API.
- Instagram connection and milestone are optional.
- Programme catalogue and matching remain local mocks behind replaceable module boundaries.
- Partial saves must never assign a programme.
- Final matching must be scoped to the authenticated user and use combined Stage 1 and Stage 2 answers.
- Finalization failures must preserve answers and record no completion or assignment.

---

### Task 1: Executable API regression tests

**Files:**

- Modify: `api/src/**/*.test.ts`
- Create: `api/src/challenge-setup/challenge-setup.service.test.ts`
- Modify: `api/src/challenge-setup/programmes/programme.test.ts`

**Interfaces:**

- Consumes: configured `yarn test` Node runner.
- Produces: executable tests for finalization and combined matching behavior.

- [ ] Replace incompatible default `node:test` imports with named imports.
- [ ] Run `yarn test` in `api` and confirm the new tests fail for missing finalization behavior.
- [ ] Keep each failure tied to one acceptance criterion.

### Task 2: Authoritative completion contract

**Files:**

- Modify: `api/src/challenge-setup/challenge-setup.schemas.ts`
- Modify: `api/src/challenge-setup/challenge-setup.controller.ts`
- Modify: `api/src/challenge-setup/challenge-setup.service.ts`
- Modify: `api/src/challenge-setup/programmes/programme-matcher.ts`
- Modify: `api/src/challenge-setup/entities/challenge-setup.entity.ts`
- Modify: `api/src/database/migrations/1784000000000-ChallengeSetup.ts`

**Interfaces:**

- Produces: `POST /challenge-setup/complete`, full server validation, combined matcher input, and `programmeAssignedAt`.

- [ ] Add failing tests proving partial saves do not match.
- [ ] Add failing tests proving finalization rejects incomplete required answers.
- [ ] Add failing tests proving Stage 1 and Stage 2 values reach the matcher.
- [ ] Implement the minimal completion service and controller endpoint.
- [ ] Use a TypeORM transaction for completion/assignment timestamps and the active programme ID.
- [ ] Run focused tests until green, then refactor without behavior changes.

### Task 3: Platform and optional-step rules

**Files:**

- Modify: `api/src/challenge-setup/challenge-setup.schemas.ts`
- Modify: `web/src/schemas/challenge-setup.schema.ts`
- Modify: `web/src/components/challenge-setup/multi-select-step.tsx`
- Modify: `web/src/components/challenge-setup/connect-instagram-step.tsx`

**Interfaces:**

- Produces: two-platform maximum, Coming soon labels, and persisted connection-state rendering.

- [ ] Add failing schema/helper tests for a third platform selection.
- [ ] Enforce `.max(2)` in API and web schemas.
- [ ] Prevent a third selection and render a visible two-platform hint.
- [ ] Render non-Instagram choices with a Coming soon label while preserving selection.
- [ ] Render connected/skipped confirmation from the saved boolean value.

### Task 4: Final-submit flow and navigation

**Files:**

- Modify: `web/src/services/challenge-setup.service.ts`
- Modify: `web/src/hooks/challenge-setup/use-challenge-setup-mutations.ts`
- Modify: `web/src/hooks/challenge-setup/use-challenge-setup-flow.ts`
- Modify: `web/src/components/challenge-setup/challenge-setup-flow.tsx`
- Modify: `web/src/components/challenge-setup/challenge-setup-experience.tsx`
- Create: `web/src/app/(protected)/challenge-setup/loading.tsx`

**Interfaces:**

- Consumes: `POST /challenge-setup/complete`.
- Produces: final-only matching, first-step dashboard Back, loading skeleton, and direct Welcome navigation.

- [ ] Add failing helper tests for first-step Back and final completion eligibility where the test setup supports them.
- [ ] Keep step saves for resume, but call completion only from the final action.
- [ ] Disable final submission only when required values are invalid or a request is pending.
- [ ] Preserve answers and display retry feedback on save/match failure.
- [ ] Route directly to `/challenge-setup/welcome` after completion.
- [ ] Add a route-level skeleton for saved-answer loading.

### Task 5: Verification and criteria audit

**Files:**

- Review all modified files and the ClickUp acceptance checklist.

- [ ] Run `yarn test` in `api` and inspect the complete result.
- [ ] Run `yarn lint` and `yarn build` in both `api` and `web`.
- [ ] Inspect `git diff --check` and restore generated-only changes.
- [ ] Map every ClickUp acceptance criterion to code and test evidence.
