import assert from "node:assert/strict";
import test from "node:test";
import { contentSyncHooks } from "./hooks";
import { projectDocument } from "./mappings";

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
