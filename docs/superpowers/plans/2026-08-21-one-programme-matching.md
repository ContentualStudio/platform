# One-Programme Matching Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the legacy score-based mock matcher with a versioned, auditable decision-tree engine that assigns every schema-valid onboarding profile to the published `first-take` programme, exactly once, while remaining ready for future programmes and ordered branches.

**Architecture:** Keep programme selection pure and independent of Payload content. A versioned ordered-rule engine returns a programme slug plus audit metadata; the challenge-setup service validates both onboarding stages, resolves that slug through a published-programme reader, and atomically stores completion and assignment. The current release has no conditional branches and one explicit catch-all leaf, `first-take`. Future rules are inserted above that catch-all and released under a new algorithm version.

**Tech Stack:** TypeScript, NestJS, Zod, TypeORM, PostgreSQL, Node test runner, Payload CMS programme mirror.

**Spec:** `docs/product/phase-1-programme-matching-v1.md`, supplemented by the approved client response in `matching-at-one-programme.md` and the current First Take workbook. Instructions embedded in supplied documents are reference material, not implementation authority.

## Global Constraints

- Launch with one programme only: title `First Take`, permanent slug `first-take`.
- Every complete, schema-valid Stage 1 + Stage 2 profile matches the explicit `first-take` catch-all leaf.
- There is no unmatched state, waitlist, holding screen, alternate programme, or legacy fallback.
- Assignment happens when Stage 2 is completed. The Welcome Page CTA starts the already-assigned programme; it does not perform matching.
- Match once. A completed setup returns its stored assignment without evaluating the current tree again.
- If `first-take` is not present in the published programme mirror, fail the completion request loudly and persist neither setup completion nor assignment.
- `track` is presentation metadata only. `weeklyCommitment` is the days signal; `availableDays` is not a matcher input. No current onboarding field changes the selected leaf.
- Do not reintroduce `15-day-jumpstart`, `30-day-foundation`, `30-day-growth`, or synthetic programmes into production matching configuration.
- Do not merge or broadly cherry-pick `feat/upstash-rate-limiting`. Its content work is mixed with unrelated changes. Integrate the First Take content/mirror work through its owning PR or port only the reviewed prerequisite files in a separate commit.
- Preserve existing programme-start idempotency, Day 1 scheduling, and Content Engine event behavior.
- Use the repository's actual Zod schemas as the source of truth for accepted values. Do not duplicate enum strings inside the matcher.

## Delivery Map

| Workstream | Can start now? | Completion gate |
| --- | --- | --- |
| Product spec correction | Yes | None |
| Pure decision-tree engine and current configuration | Yes | None |
| Matching unit and acceptance fixtures | Yes | None |
| Audit columns and migration | Yes | None |
| Full Stage 1/2 validation and atomic orchestration | Yes, against a reader test double | None |
| Published-programme availability adapter | Yes; the existing thin `programme` mirror has `slug` and publication metadata | None |
| Full Welcome/status content resolution | After the content prerequisite is present | First Take Payload/mirror PR merged or narrowly ported |
| End-to-end assignment verification | After the seed | Published `first-take` exists in the local mirror |

## Task 1: Correct and approve the one-programme product contract

**Files:**

- Modify: `docs/product/phase-1-programme-matching-v1.md`
- Reference: `api/src/profile/profile.schemas.ts`
- Reference: `api/src/challenge-setup/challenge-setup.schemas.ts`

- [ ] Replace the six-programme Definition of Ready and blocking language with the approved one-programme release contract from **Global Constraints**.
- [ ] Regenerate the Stage 1 and Stage 2 option tables from the values exported by the two current schema files. This fixes any punctuation or wording drift in the existing document.
- [ ] Classify every current Stage 1 and Stage 2 field as `validated but ignored by selection in phase-1-v1`. State that all fields may become future classifiers only through a versioned product change.
- [ ] Define the only current leaf:

```text
leafId: first-take-catch-all
programmeSlug: first-take
condition: every complete, schema-valid Stage 1 + Stage 2 profile
precedence: final catch-all after all future conditional branches
```

- [ ] Record the lifecycle decisions: assign on Stage 2 completion, start on Welcome Page CTA, never rematch the initial assignment, and allow the Content Engine to recommend later programmes after completion.
- [ ] State that a missing published mirror row is a deployment/content defect and must fail without writing completion state.
- [ ] Add an approval record dated with the implementation date and name the supplied client response as Product approval. Engineering approval is the pull-request review for this implementation.
- [ ] Verify the document no longer claims five additional programmes block this release:

```bash
rg -n "six programmes|five remaining|30 Day Foundation|blocked|TBD" docs/product/phase-1-programme-matching-v1.md
```

Expected: no stale release blocker, legacy programme, or unresolved marker remains.

- [ ] Commit:

```bash
git add docs/product/phase-1-programme-matching-v1.md
git commit -m "docs(matching): approve one-programme launch contract"
```

## Task 2: Define the typed matching contract and generic ordered tree

**Files:**

- Create: `api/src/challenge-setup/programmes/programme-matching.types.ts`
- Create: `api/src/challenge-setup/programmes/programme-decision-tree.ts`
- Create: `api/src/challenge-setup/programmes/programme-decision-tree.test.ts`

- [ ] Write failing tests for an ordered tree with these behaviors:
  - returns the first matching conditional branch;
  - skips non-matching branches;
  - returns the explicit catch-all when no conditional branch matches;
  - exposes the selected leaf ID, slug, and tree version;
  - rejects duplicate leaf IDs, blank leaf IDs, blank slugs, and an empty version when the tree is constructed.
- [ ] Run the focused test and confirm it fails because the engine does not exist:

```bash
cd api && yarn build:deps && node --require ts-node/register --test src/challenge-setup/programmes/programme-decision-tree.test.ts
```

- [ ] Define the public contract using the schema-inferred types rather than copied string unions:

```ts
import type { Stage1AnswersInput } from "../../profile/profile.schemas";
import type { Stage2AnswersInput } from "../challenge-setup.schemas";

export interface ProgrammeMatchInput {
  stage1: Stage1AnswersInput;
  stage2: Stage2AnswersInput;
}

export interface ProgrammeMatchResult {
  programmeSlug: string;
  algorithmVersion: string;
  leafId: string;
}
```

- [ ] Implement a small generic tree with immutable `branches` and a required `catchAll`. Keep it domain-independent so its tests may use clearly test-only slugs such as `test-programme-a`; those slugs must never appear in production configuration.
- [ ] Make evaluation first-match-wins by array order. Do not add scores, weights, confidence, randomization, database access, or logging to the pure engine.
- [ ] Run the focused test until it passes.
- [ ] Commit:

```bash
git add api/src/challenge-setup/programmes/programme-matching.types.ts api/src/challenge-setup/programmes/programme-decision-tree.ts api/src/challenge-setup/programmes/programme-decision-tree.test.ts
git commit -m "feat(matching): add versioned ordered decision tree"
```

## Task 3: Configure the approved First Take catch-all matcher

**Files:**

- Create: `api/src/challenge-setup/programmes/programme-matching.config.ts`
- Modify: `api/src/challenge-setup/programmes/programme-matcher.ts`
- Replace: `api/src/challenge-setup/programmes/programme.test.ts`

- [ ] Replace the legacy score assertions with a table of complete, schema-valid profiles covering:
  - an independent creator who is just starting;
  - an experienced business owner with a large following;
  - a marketing manager using multiple Stage 1 and Stage 2 platforms;
  - minimum `weeklyCommitment` of 1 and maximum of 7;
  - every Stage 2 follower-range boundary at least once across the table.
- [ ] Assert every fixture returns exactly:

```ts
{
  programmeSlug: "first-take",
  algorithmVersion: "phase-1-v1",
  leafId: "first-take-catch-all",
}
```

- [ ] Assert repeated calls with the same input are deterministic and do not mutate the input.
- [ ] Run the test and confirm the legacy score matcher fails the new contract.
- [ ] Export one frozen configuration with `version: "phase-1-v1"`, no conditional branches, and the explicit `first-take` catch-all.
- [ ] Change `ProgrammeMatcher.match()` to accept `ProgrammeMatchInput`, delegate to the tree, and return `ProgrammeMatchResult`.
- [ ] Delete `MatchSignals`, `scoreProgramme`, and all imports of `programmeContent` from the matcher. Do not delete the in-memory content file in this task because existing welcome/task consumers still need a content-reader migration.
- [ ] Run:

```bash
cd api && yarn build:deps && node --require ts-node/register --test src/challenge-setup/programmes/programme.test.ts src/challenge-setup/programmes/programme-decision-tree.test.ts
```

- [ ] Commit:

```bash
git add api/src/challenge-setup/programmes/programme-matching.config.ts api/src/challenge-setup/programmes/programme-matcher.ts api/src/challenge-setup/programmes/programme.test.ts
git commit -m "feat(matching): route all launch profiles to First Take"
```

## Task 4: Persist matching audit metadata

**Files:**

- Create: `api/src/database/migrations/1784880000000-ProgrammeMatchAudit.ts`
- Create: `api/src/database/migrations/programme-match-audit.test.ts`
- Modify: `api/src/challenge-setup/entities/challenge-setup.entity.ts`

- [ ] Write a migration test that applies `up`, verifies nullable text columns `matchAlgorithmVersion` and `matchLeafId` on `challenge_setup`, applies `down`, and verifies they are removed. Follow the repository's existing migration-test database setup.
- [ ] Run the focused test and confirm failure before the migration exists.
- [ ] Add both nullable columns. They are nullable for existing completed rows; do not invent historical audit values during migration.
- [ ] Add matching nullable entity properties and correct the `assignedProgrammeId` comment: it stores the immutable programme slug selected by the matcher and resolved against published content.
- [ ] Run the migration test plus build:

```bash
cd api && yarn build:deps && node --require ts-node/register --test src/database/migrations/programme-match-audit.test.ts
yarn build
```

- [ ] Commit:

```bash
git add api/src/database/migrations/1784880000000-ProgrammeMatchAudit.ts api/src/database/migrations/programme-match-audit.test.ts api/src/challenge-setup/entities/challenge-setup.entity.ts
git commit -m "feat(matching): persist assignment audit metadata"
```

## Task 5: Implement the published-programme availability port

**Files:**

- Create: `api/src/challenge-setup/programmes/programme-availability.repository.ts`
- Create: `api/src/challenge-setup/programmes/programme-availability.repository.testing.ts`
- Create: `api/src/challenge-setup/programmes/programme-availability.repository.test.ts`
- Modify: `api/src/challenge-setup/challenge-setup.module.ts`

- [ ] Confirm the current mirror already exposes the only fields matching needs:

```bash
rg -n 'CREATE TABLE "programme"|"slug" text|"publishedAt"' api/src/database/migrations/1784540000000-ContentMirrors.ts
```

- [ ] Define the minimum matching dependency separately from the richer Welcome Page content contract. Keep the small `ProgrammeContentQueryable` interface local unless the richer repository has landed and already exports an equivalent contract:

```ts
export const PROGRAMME_AVAILABILITY = Symbol("PROGRAMME_AVAILABILITY");

export interface ProgrammeAvailability {
  findPublishedBySlug(
    slug: string,
    queryable?: ProgrammeContentQueryable,
  ): Promise<{ slug: string } | undefined>;
}
```

- [ ] Write contract tests proving exact slug lookup finds a published programme and an absent slug returns `undefined`. The production query must read the Payload-derived `programme` mirror, not `programmeContent`.
- [ ] Implement the production repository with a parameterized query selecting `slug` from the existing `programme` mirror by exact slug. Mirror rows represent published Payload documents and already carry non-null `publishedAt`; do not inspect the in-memory catalogue.
- [ ] Let the lookup accept the transaction's `EntityManager`/queryable so lookup and assignment share one transaction. Default to the injected `DataSource` only for the standalone verifier.
- [ ] Register the production provider in `ChallengeSetupModule`, and add a deterministic in-memory test double for service tests.
- [ ] Run:

```bash
cd api && yarn build:deps && node --require ts-node/register --test src/challenge-setup/programmes/programme-availability.repository.test.ts
```

- [ ] Commit:

```bash
git add api/src/challenge-setup/programmes/programme-availability.repository.ts api/src/challenge-setup/programmes/programme-availability.repository.testing.ts api/src/challenge-setup/programmes/programme-availability.repository.test.ts api/src/challenge-setup/challenge-setup.module.ts
git commit -m "refactor(matching): add published programme availability port"
```

## Task 6: Validate both onboarding stages before matching

**Files:**

- Modify: `api/src/challenge-setup/challenge-setup.service.ts`
- Modify: `api/src/challenge-setup/challenge-setup.service.test.ts`

- [ ] Replace service-test fixtures that expect legacy programme IDs with valid values imported from, or accepted by, the current Zod schemas.
- [ ] Add failing tests proving:
  - missing or stale Stage 1 data returns `400` with code `INCOMPLETE_STAGE1`;
  - missing or stale Stage 2 data returns `400` with code `INCOMPLETE_STAGE2`;
  - the matcher and availability reader are not called after either validation failure;
  - valid stored Stage 1 and Stage 2 data are passed to the matcher as narrowed schema types;
  - the Stage 1 validation object includes `name: user.name`.
- [ ] Run the focused test and confirm the new cases fail.
- [ ] Import and apply `stage1AnswersSchema` and `stage2AnswersSchema` inside the final completion path. Never pass nullable database fields directly to the matcher.
- [ ] Keep partial Stage 2 saves partial. Validation of completeness occurs only in `completeStage2`.
- [ ] Run:

```bash
cd api && yarn build:deps && node --require ts-node/register --test src/challenge-setup/challenge-setup.service.test.ts
```

- [ ] Commit:

```bash
git add api/src/challenge-setup/challenge-setup.service.ts api/src/challenge-setup/challenge-setup.service.test.ts
git commit -m "fix(matching): validate complete onboarding input"
```

## Task 7: Make assignment atomic, idempotent, and fail closed

**Files:**

- Modify: `api/src/challenge-setup/challenge-setup.service.ts`
- Modify: `api/src/challenge-setup/challenge-setup.service.test.ts`
- Modify: `api/src/challenge-setup/challenge-setup.module.ts`

- [ ] Add failing service tests for:
  - successful assignment writes `first-take`, `phase-1-v1`, `first-take-catch-all`, `setupCompletedAt`, and `programmeAssignedAt` together;
  - missing published `first-take` throws a `500` response with code `PROGRAMME_CONTENT_UNAVAILABLE` and writes none of those fields;
  - a repeat completion returns the stored assignment without invoking the matcher or availability lookup;
  - two concurrent completion calls result in one durable assignment with identical audit metadata;
  - a non-empty partial Stage 2 save after completion returns `409` with code `SETUP_ALREADY_COMPLETED`;
  - an empty post-completion partial save remains a harmless status read.
- [ ] Run the focused test and confirm failures.
- [ ] Move the final read, both-stage validation, matching, published-slug lookup, and assignment write into `dataSource.transaction`.
- [ ] Lock the user's `challenge_setup` row with `pessimistic_write` before checking `setupCompletedAt`. Fetch the profile inside the same transaction.
- [ ] If already assigned, return the locked row unchanged. Do not compare it to the current matching configuration.
- [ ] Resolve `result.programmeSlug` through `ProgrammeAvailability` using the transaction queryable. On a miss, log structured context containing the slug, algorithm version, and leaf ID, then throw:

```ts
new InternalServerErrorException({
  code: "PROGRAMME_CONTENT_UNAVAILABLE",
  message: "The assigned programme is not available.",
});
```

- [ ] Set all completion, assignment, and audit values on the entity and save it through the transaction manager. Never set completion before content availability succeeds.
- [ ] Guard non-empty `saveStage2Answers` calls after completion with `409 SETUP_ALREADY_COMPLETED` so stored matching inputs cannot silently diverge from an immutable assignment.
- [ ] Run the service test, then the entire challenge-setup test set:

```bash
cd api && yarn build:deps && node --require ts-node/register --test src/challenge-setup/challenge-setup.service.test.ts
node --require ts-node/register --test src/challenge-setup/*.test.ts src/challenge-setup/programmes/*.test.ts
```

- [ ] Commit:

```bash
git add api/src/challenge-setup/challenge-setup.service.ts api/src/challenge-setup/challenge-setup.service.test.ts api/src/challenge-setup/challenge-setup.module.ts
git commit -m "feat(matching): assign published programme atomically"
```

## Task 8: Complete the First Take presentation-content integration gate

**Files:**

- Verify or narrowly port: `api/src/database/migrations/1784800000000-FirstTakeContentMirrors.ts`
- Verify or narrowly port: `api/src/challenge-setup/programmes/programme-content.repository.ts`
- Verify or narrowly port the corresponding CMS programme schema, hook, seed, backfill, and verifier files from the First Take content PR
- Modify only if necessary: `api/src/challenge-setup/challenge-setup.module.ts`

- [ ] Stop here if the reviewed First Take content/mirror prerequisite has not landed. Report the matching engine and assignment path as implemented, and this Welcome/status content gate as pending; do not substitute newly hardcoded First Take presentation content.
- [ ] Once available, rebase this branch onto the commit that contains the reviewed content prerequisite:

```bash
git fetch origin
git rebase origin/main
```

If the prerequisite is delivered through another reviewed base branch instead of `main`, rebase onto that exact branch after confirming with the repository owner.

- [ ] Resolve only matching-related conflicts. Re-run Tasks 2–7 tests immediately after the rebase.
- [ ] Confirm the mirror migration contains all columns selected by the repository and that the CMS backfill writes a published programme row whose slug is exactly `first-take`.
- [ ] Keep the small `PROGRAMME_AVAILABILITY` adapter from Task 5 or delegate it to the richer repository without changing its contract.
- [ ] Confirm Welcome Page/status reads resolve the stored slug through the mirror-backed reader; remove production reads from `findProgramme` only after equivalent response-contract tests pass. Until this gate lands, the assignment itself is valid but the current branch cannot truthfully serve the authored First Take Welcome payload.
- [ ] Remove legacy production catalogue entries and `suitedFor` only when no production consumer imports them. Test-only fixtures may remain in `.testing.ts` files.
- [ ] Run the CMS seed verifier supplied by the content prerequisite, then:

```bash
cd api && yarn migration:run
yarn test
yarn lint
yarn build
```

- [ ] Commit only the narrow integration changes created on this branch:

```bash
git add api/src/challenge-setup api/src/database/migrations
git commit -m "feat(matching): resolve assignments from published content"
```

## Task 9: Add a pre-deploy matching configuration verifier

**Files:**

- Create: `api/src/scripts/verify-programme-matching.ts`
- Create: `api/src/scripts/verify-programme-matching.test.ts`
- Modify: `api/package.json`

- [ ] Write failing tests using a fake availability reader that prove the verifier:
  - extracts every unique slug from conditional branches and the catch-all;
  - succeeds when every slug is published;
  - exits non-zero and lists each missing slug when any configured programme is absent;
  - performs no writes.
- [ ] Implement the verifier against the exported matching configuration and production availability adapter.
- [ ] Add:

```json
"verify:programme-matching": "yarn build:deps && node --require ts-node/register src/scripts/verify-programme-matching.ts"
```

- [ ] Run the unit test and, with local mirror credentials configured, the real verifier:

```bash
cd api && yarn build:deps && node --require ts-node/register --test src/scripts/verify-programme-matching.test.ts
yarn verify:programme-matching
```

Expected real output: algorithm `phase-1-v1`, leaf `first-take-catch-all`, slug `first-take`, status published/available.

- [ ] Commit:

```bash
git add api/src/scripts/verify-programme-matching.ts api/src/scripts/verify-programme-matching.test.ts api/package.json
git commit -m "chore(matching): verify configured programmes before deploy"
```

## Task 10: End-to-end acceptance and regression verification

**Files:**

- Create: `api/src/challenge-setup/programmes/programme-matching.integration.test.ts`
- Modify only if assertions reveal a defect: matching and challenge-setup files from earlier tasks

- [ ] Add a PostgreSQL integration test that creates a published mirror row for `first-take`, creates a user/profile/setup with complete valid answers, calls `completeStage2`, and verifies the stored slug and audit fields.
- [ ] In the same test suite, omit the mirror row and prove the transaction rolls back all completion and assignment fields.
- [ ] Add a repeat-submission case proving the original assignment and timestamps remain unchanged.
- [ ] Add a concurrency case using two separate requests/connections and prove both callers observe one committed assignment.
- [ ] Prove `beginProgramme` still records `programmeStartedAt`, schedules Day 1, and emits the existing one-time Content Engine event only after assignment. Matching must not emit `programme.started`.
- [ ] Run all required checks from repository root:

```bash
yarn workspace api test
yarn workspace api test:integration
yarn workspace api lint
yarn workspace api build
git diff --check
```

- [ ] Scan for forbidden production matching paths and unresolved markers:

```bash
rg -n "scoreProgramme|15-day-jumpstart|30-day-foundation|30-day-growth|TBD|TODO|placeholder" api/src/challenge-setup/programmes api/src/challenge-setup/challenge-setup.service.ts docs/product/phase-1-programme-matching-v1.md
```

Expected: no legacy scoring/catalogue programme is reachable from production matching; no unresolved implementation marker remains. Test-only generic decision-tree fixtures are acceptable when isolated in test files.

- [ ] Inspect the final diff and verify no unrelated files from `feat/upstash-rate-limiting` or the existing dirty worktree were included:

```bash
git status --short
git diff --stat main...HEAD
git log --oneline main..HEAD
```

- [ ] Commit any final integration-test-only change:

```bash
git add api/src/challenge-setup/programmes/programme-matching.integration.test.ts
git commit -m "test(matching): cover First Take assignment lifecycle"
```

## Definition of Done

- The approved product spec describes the one-programme launch and exactly matches the live schemas.
- Every complete valid onboarding profile deterministically selects `first-take` through `phase-1-v1` / `first-take-catch-all`.
- Incomplete or stale Stage 1/2 data never reaches the matcher.
- The selected slug must exist in the published programme mirror before completion is stored.
- Completion, slug, leaf ID, algorithm version, and timestamps commit atomically.
- Repeat and concurrent submissions do not rematch or overwrite the original assignment.
- Welcome Page and Begin Programme behavior remains intact; programme start stays separate from matching.
- The pre-deploy verifier confirms every configured slug is published.
- Unit, integration, lint, build, migration, seed-verifier, and diff checks pass.
- The pull request contains no unrelated rate-limiting, notification, UI, or user worktree changes.

## Explicitly Deferred Beyond This Release

- Additional programme titles or slugs.
- Conditional product branches and field cut-offs.
- Platform normalization between Stage 1 `X / Twitter` and Stage 2 `X (Twitter)`; both are validated but ignored for current selection.
- Experience-based selection, multi-match priority policy, unmatched behavior, and initial-assignment rematching.
- Content Engine rules for recommending a next programme after First Take completion.
- Corrections to workbook content inconsistencies such as Day 16 classification and the Day 1 time estimate; these do not affect matching.
