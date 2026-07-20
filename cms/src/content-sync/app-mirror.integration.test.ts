import assert from "node:assert/strict";
import test, { after, beforeEach } from "node:test";
import { Pool } from "pg";
import {
  deleteProjection,
  replaceCollection,
  upsertProjection,
} from "./app-mirror";
import { projectDocument } from "./mappings";

// These cover the generated SQL, which unit tests cannot reach. They run only
// when pointed at a database that has the app mirror migration applied:
//
//   APP_MIRROR_DATABASE_URL=postgresql://... yarn workspace @contentual/cms test
const connectionString = process.env.APP_MIRROR_DATABASE_URL;
const options = {
  skip: connectionString
    ? false
    : "APP_MIRROR_DATABASE_URL is not set; skipping app mirror integration tests",
};

const pool = connectionString ? new Pool({ connectionString }) : undefined;

after(async () => {
  await pool?.end();
});

beforeEach(async () => {
  await pool?.query(
    `TRUNCATE programme, studio_lessons, engine_rules, content_mirror_sync_events`,
  );
});

function programme(id: number, title: string, lessons: unknown[]) {
  return projectDocument("programmes", {
    _status: "published",
    description: null,
    id,
    lessons,
    slug: `p-${id}`,
    title,
    updatedAt: "2026-07-20T10:00:00.000Z",
  });
}

async function rows(table: string): Promise<Record<string, unknown>[]> {
  const result = await pool!.query(
    `SELECT * FROM ${table} ORDER BY "sourceDocumentId"`,
  );

  return result.rows;
}

test("publishing inserts a row and re-publishing updates it in place", options, async () => {
  await upsertProjection(programme(1, "One", [{ id: 5 }, 6]), "job-1");

  let current = await rows("programme");
  assert.equal(current.length, 1);
  assert.equal(current[0].title, "One");
  assert.deepEqual(current[0].lessonIds, ["5", "6"]);
  assert.equal(current[0].description, null);

  await upsertProjection(programme(1, "One Renamed", [{ id: 5 }]), "job-2");

  current = await rows("programme");
  assert.equal(current.length, 1, "re-publish must not insert a second row");
  assert.equal(current[0].title, "One Renamed");
  assert.deepEqual(current[0].lessonIds, ["5"]);
});

test("jsonb and relationship columns round-trip, and deletes remove the row", options, async () => {
  await upsertProjection(
    projectDocument("lessons", {
      _status: "published",
      body: { root: { children: [{ text: "hi" }] } },
      id: 77,
      pdfTemplate: { id: 3 },
      slug: "l-77",
      summary: "",
      title: "Lesson",
      updatedAt: "2026-07-20T10:00:00.000Z",
    }),
    "job-3",
  );

  const lessons = await rows("studio_lessons");
  assert.deepEqual(lessons[0].body, { root: { children: [{ text: "hi" }] } });
  assert.equal(lessons[0].pdfTemplateId, "3");
  assert.equal(lessons[0].summary, null, "an empty string projects as null");

  await deleteProjection("lessons", "77", "job-4");
  assert.equal((await rows("studio_lessons")).length, 0);
});

test("backfill inserts missing rows, updates changed rows, and drops orphans", options, async () => {
  await upsertProjection(programme(1, "One", []), "job-5");
  await upsertProjection(programme(2, "Orphan", []), "job-6");

  await replaceCollection(
    "programmes",
    [programme(1, "Backfilled", [{ id: 9 }]), programme(3, "Fresh", [])],
    "job-7",
  );

  const current = await rows("programme");
  assert.deepEqual(
    current.map((row) => [row.sourceDocumentId, row.title]),
    [
      ["1", "Backfilled"],
      ["3", "Fresh"],
    ],
  );
  assert.deepEqual(current[0].lessonIds, ["9"]);

  // The staging table is transaction-scoped; a leak would break the next run.
  const leaked = await pool!.query(
    `SELECT to_regclass('content_mirror_backfill_stage') AS stage`,
  );
  assert.equal(leaked.rows[0].stage, null, "staging table leaked");
});

test("backfill of an empty published set clears the mirror", options, async () => {
  await upsertProjection(programme(1, "One", []), "job-8");
  await replaceCollection("programmes", [], "job-9");

  assert.equal((await rows("programme")).length, 0);
});

test("backfill stages more rows than fit in a single insert", options, async () => {
  const many = Array.from({ length: 1200 }, (_, index) =>
    programme(1000 + index, `Bulk ${index}`, [{ id: index }]),
  );

  await replaceCollection("programmes", many, "job-10");

  assert.equal((await rows("programme")).length, 1200);
});

test("every sync operation records an observable outcome", options, async () => {
  await upsertProjection(programme(1, "One", []), "job-11");
  await deleteProjection("programmes", "1", "job-12");
  await replaceCollection("programmes", [], "job-13");

  const events = await pool!.query(
    `SELECT "operation", "status", "payloadJobId"
     FROM content_mirror_sync_events ORDER BY "id"`,
  );

  assert.deepEqual(
    events.rows,
    [
      { operation: "upsert", status: "succeeded", payloadJobId: "job-11" },
      { operation: "delete", status: "succeeded", payloadJobId: "job-12" },
      { operation: "backfill", status: "succeeded", payloadJobId: "job-13" },
    ],
  );
});
