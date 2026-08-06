import assert from "node:assert/strict";
import test from "node:test";
import {
  conditionSourceTokens,
  dedupeScopeTokens,
  effectTypeTokens,
  eventNameTokens,
  operatorTokens,
} from "@contentual/content-engine-vocabulary";
import { contentSyncHooks } from "./hooks";
import { projectDocument } from "./mappings";

function ruleDoc(overrides: Record<string, unknown> = {}) {
  return {
    _status: "published" as const,
    active: true,
    conditions: [],
    dedupeScope: dedupeScopeTokens.oncePerUser,
    description: null,
    effectType: effectTypeTokens.inAppMessage,
    id: 4,
    key: "welcome-nudge",
    message: "Nice work",
    name: "Welcome nudge",
    triggerEvent: eventNameTokens.taskCompleted,
    updatedAt: "2026-07-21T09:00:00.000Z",
    ...overrides,
  };
}

test("projects a programme with stable source and relationship ids", () => {
  const projection = projectDocument("programmes", {
    _status: "published",
    description: "A focused programme.",
    id: 42,
    lessons: [{ id: 9 }, 10, { id: "11" }],
    slug: "focus",
    title: "Focus",
    updatedAt: "2026-07-20T10:00:00.000Z",
  });

  assert.deepEqual(projection, {
    collection: "programmes",
    columns: {
      description: "text",
      lessonIds: "text[]",
      slug: "text",
      title: "text",
    },
    publishedAt: "2026-07-20T10:00:00.000Z",
    sourceDocumentId: "42",
    sourceUpdatedAt: "2026-07-20T10:00:00.000Z",
    table: "programme",
    values: {
      description: "A focused programme.",
      // Relationship ids are normalised to text so the mirror column type is
      // stable whichever shape Payload returns.
      lessonIds: ["9", "10", "11"],
      slug: "focus",
      title: "Focus",
    },
  });
});

test("projects an unset optional field as null rather than an empty string", () => {
  const projection = projectDocument("tasks", {
    _status: "published",
    id: 3,
    instructions: null,
    lesson: null,
    slug: "warm-up",
    title: "Warm up",
    updatedAt: "2026-07-20T10:00:00.000Z",
  });

  assert.deepEqual(projection.values, {
    instructions: null,
    lessonId: null,
    slug: "warm-up",
    title: "Warm up",
  });
});

test("projects both engine catalogues with a real boolean active flag", () => {
  const badge = projectDocument("engine-badges", {
    _status: "published",
    active: false,
    description: "Seven days in a row.",
    id: 8,
    key: "streak-7",
    name: "Seven day streak",
    updatedAt: "2026-07-21T09:00:00.000Z",
  });

  assert.deepEqual(badge, {
    collection: "engine-badges",
    columns: {
      active: "boolean",
      description: "text",
      key: "text",
      name: "text",
    },
    publishedAt: "2026-07-21T09:00:00.000Z",
    sourceDocumentId: "8",
    sourceUpdatedAt: "2026-07-21T09:00:00.000Z",
    table: "engine_badges",
    values: {
      // A deactivated definition must arrive as false, not null and not "false":
      // runtime consumers distinguish deactivated from unknown.
      active: false,
      description: "Seven days in a row.",
      key: "streak-7",
      name: "Seven day streak",
    },
  });

  const callType = projectDocument("engine-call-types", {
    _status: "published",
    active: true,
    description: null,
    id: 3,
    key: "strategy",
    name: "Strategy call",
    updatedAt: "2026-07-21T09:00:00.000Z",
  });

  assert.equal(callType.table, "engine_call_types");
  assert.deepEqual(callType.values, {
    active: true,
    description: null,
    key: "strategy",
    name: "Strategy call",
  });
});

test("treats a missing catalogue active flag as inactive", () => {
  const projection = projectDocument("engine-badges", {
    _status: "published",
    id: 9,
    key: "founder",
    name: "Founder",
    updatedAt: "2026-07-21T09:00:00.000Z",
  });

  assert.equal(projection.values.active, false);
});

test("projects an engine rule in evaluator shape", () => {
  const projection = projectDocument(
    "engine-rules",
    ruleDoc({
      conditions: [
        {
          source: conditionSourceTokens.event,
          field: "contentType",
          operator: operatorTokens.eq,
          value: "video",
          // Payload's array row id is an authoring artefact, not rule data.
          id: "row-1",
        },
        {
          source: conditionSourceTokens.user,
          field: "programmes_completed",
          operator: operatorTokens.gte,
          value: 2,
        },
      ],
      description: "Nudge after the first video.",
    }),
  );

  assert.deepEqual(projection, {
    collection: "engine-rules",
    columns: {
      key: "text",
      name: "text",
      description: "text",
      triggerEvent: "text",
      conditions: "jsonb",
      effectType: "text",
      effectParams: "jsonb",
      dedupeScope: "text",
      active: "boolean",
    },
    publishedAt: "2026-07-21T09:00:00.000Z",
    sourceDocumentId: "4",
    sourceUpdatedAt: "2026-07-21T09:00:00.000Z",
    table: "engine_rules",
    values: {
      key: "welcome-nudge",
      name: "Welcome nudge",
      description: "Nudge after the first video.",
      triggerEvent: eventNameTokens.taskCompleted,
      conditions: [
        {
          source: conditionSourceTokens.event,
          field: "contentType",
          operator: operatorTokens.eq,
          value: "video",
        },
        {
          source: conditionSourceTokens.user,
          field: "programmes_completed",
          operator: operatorTokens.gte,
          value: 2,
        },
      ],
      effectType: effectTypeTokens.inAppMessage,
      effectParams: { message: "Nice work" },
      dedupeScope: dedupeScopeTokens.oncePerUser,
      active: true,
    },
  });
});

test("projects every supported effect's parameters with normalized ids", () => {
  const effectParamsOf = (overrides: Record<string, unknown>) =>
    projectDocument("engine-rules", ruleDoc({ message: null, ...overrides }))
      .values.effectParams;

  assert.deepEqual(
    effectParamsOf({
      effectType: effectTypeTokens.suggestProgramme,
      programme: 12,
    }),
    { programmeSourceId: "12" },
  );
  assert.deepEqual(
    effectParamsOf({
      effectType: effectTypeTokens.unlockProgramme,
      // A populated relationship normalizes to the same id as a raw one.
      programme: { id: 12 },
    }),
    { programmeSourceId: "12" },
  );
  assert.deepEqual(
    effectParamsOf({ effectType: effectTypeTokens.awardBadge, badge: 7 }),
    { badgeSourceId: "7" },
  );
  assert.deepEqual(
    effectParamsOf({ effectType: effectTypeTokens.promptCall, callType: "3" }),
    { callTypeSourceId: "3" },
  );
  assert.deepEqual(
    effectParamsOf({
      effectType: effectTypeTokens.inAppMessage,
      message: "  Keep going  ",
    }),
    { message: "Keep going" },
  );
});

test("mirrors a published inactive rule rather than dropping it", () => {
  assert.equal(
    projectDocument("engine-rules", ruleDoc({ active: false })).values.active,
    false,
  );
});

test("refuses to project a published rule that does not validate", () => {
  // Publication is gated, so this can only happen through drift. Failing loudly
  // keeps a malformed rule out of the mirror and puts the error in front of an
  // operator.
  assert.throws(
    () =>
      projectDocument(
        "engine-rules",
        ruleDoc({ effectType: effectTypeTokens.grantCall }),
      ),
    /grant_call is not available in v1/,
  );
});

test("does not queue a draft-only edit but reconciles a published transition", async () => {
  const queued: unknown[] = [];
  const hooks = contentSyncHooks("lessons");
  const afterChange = hooks.afterChange?.[0];

  assert.ok(afterChange);

  await afterChange({
    doc: { _status: "draft", id: 7 },
    previousDoc: { _status: "draft", id: 7 },
    req: {
      payload: { jobs: { queue: async (job: unknown) => queued.push(job) } },
    },
  } as never);
  assert.equal(queued.length, 0);

  await afterChange({
    doc: { _status: "published", id: 7 },
    previousDoc: { _status: "draft", id: 7 },
    req: {
      payload: { jobs: { queue: async (job: unknown) => queued.push(job) } },
    },
  } as never);

  assert.deepEqual(queued, [
    {
      input: { collection: "lessons", sourceDocumentId: "7" },
      queue: "content-mirror",
      task: "mirror-document",
    },
  ]);
});
