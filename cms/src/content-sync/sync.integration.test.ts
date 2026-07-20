import assert from "node:assert/strict";
import test, { after, beforeEach } from "node:test";
import type { Payload } from "payload";
import { Pool } from "pg";
import { backfillCollection, reconcileDocument, removeDocument } from "./sync";

// sync.ts orchestrates Payload reads, the published/draft decision, and error
// recording. It takes the Payload client as an argument, so these stub that
// client and let the real projection run against the app mirror.
//
//   APP_MIRROR_DATABASE_URL=postgresql://... yarn workspace @contentual/cms test
const connectionString = process.env.APP_MIRROR_DATABASE_URL;
const options = {
  skip: connectionString
    ? false
    : "APP_MIRROR_DATABASE_URL is not set; skipping content sync integration tests",
};

const pool = connectionString ? new Pool({ connectionString }) : undefined;

after(async () => {
  await pool?.end();
});

beforeEach(async () => {
  await pool?.query(`TRUNCATE programme, content_mirror_sync_events`);
});

interface FindCall {
  collection: string;
  where: unknown;
}

// Records what sync.ts asked Payload for, so the tests can assert on the query
// as well as the resulting rows.
function stubPayload(docs: unknown[], calls: FindCall[] = []): Payload {
  return {
    find: async (args: { collection: string; where: unknown }) => {
      calls.push({ collection: args.collection, where: args.where });
      return { docs };
    },
  } as unknown as Payload;
}

function failingPayload(message: string): Payload {
  return {
    find: async () => {
      throw new Error(message);
    },
  } as unknown as Payload;
}

function programmeDoc(overrides: Record<string, unknown> = {}) {
  return {
    _status: "published",
    description: null,
    id: 5,
    lessons: [],
    slug: "p-5",
    title: "Five",
    updatedAt: "2026-07-20T10:00:00.000Z",
    ...overrides,
  };
}

async function mirrorIds(): Promise<string[]> {
  const result = await pool!.query(
    `SELECT "sourceDocumentId" FROM programme ORDER BY 1`,
  );

  return result.rows.map((row) => row.sourceDocumentId);
}

async function events(): Promise<Record<string, unknown>[]> {
  const result = await pool!.query(
    `SELECT "operation", "status", "sourceDocumentId", "error"
     FROM content_mirror_sync_events ORDER BY id`,
  );

  return result.rows;
}

test("a published document is projected into the mirror", options, async () => {
  await reconcileDocument(stubPayload([programmeDoc()]), "programmes", "5");

  assert.deepEqual(await mirrorIds(), ["5"]);
});

test("unpublishing a document removes its mirror row", options, async () => {
  await reconcileDocument(stubPayload([programmeDoc()]), "programmes", "5");
  assert.deepEqual(await mirrorIds(), ["5"], "precondition: row is mirrored");

  // Payload keeps the document but flips it back to draft.
  await reconcileDocument(
    stubPayload([programmeDoc({ _status: "draft" })]),
    "programmes",
    "5",
  );

  assert.deepEqual(await mirrorIds(), [], "unpublish must remove the row");
  assert.equal((await events()).at(-1)?.operation, "delete");
});

test("a document that no longer exists is treated as a delete, not an error", options, async () => {
  await reconcileDocument(stubPayload([programmeDoc()]), "programmes", "5");

  // A queued publish can run after a later delete; the job must not fail
  // permanently on a not-found document.
  await reconcileDocument(stubPayload([]), "programmes", "5");

  assert.deepEqual(await mirrorIds(), []);
});

test("removeDocument deletes the row and records the outcome", options, async () => {
  await reconcileDocument(stubPayload([programmeDoc()]), "programmes", "5");

  await removeDocument("programmes", "5", "job-remove");

  assert.deepEqual(await mirrorIds(), []);
  const last = (await events()).at(-1);
  assert.equal(last?.operation, "delete");
  assert.equal(last?.status, "succeeded");
});

test("a failed projection records a failure and rethrows so the job retries", options, async () => {
  await assert.rejects(
    () => reconcileDocument(failingPayload("payload is down"), "programmes", "5", "job-fail"),
    /payload is down/,
    "the error must propagate so Payload retries the job",
  );

  const recorded = await events();
  assert.equal(recorded.length, 1);
  assert.equal(recorded[0].status, "failed");
  assert.equal(recorded[0].sourceDocumentId, "5");
  assert.match(String(recorded[0].error), /payload is down/);
});

test("backfill asks Payload only for published documents", options, async () => {
  const calls: FindCall[] = [];

  const count = await backfillCollection(
    stubPayload([programmeDoc(), programmeDoc({ id: 6, slug: "p-6" })], calls),
    "programmes",
  );

  assert.equal(count, 2);
  assert.deepEqual(await mirrorIds(), ["5", "6"]);
  assert.deepEqual(
    calls[0].where,
    { _status: { equals: "published" } },
    "drafts must be excluded at the query, not after projection",
  );
});

test("backfill removes rows whose source documents are gone", options, async () => {
  await backfillCollection(
    stubPayload([programmeDoc(), programmeDoc({ id: 6, slug: "p-6" })]),
    "programmes",
  );
  assert.deepEqual(await mirrorIds(), ["5", "6"]);

  await backfillCollection(stubPayload([programmeDoc()]), "programmes");

  assert.deepEqual(await mirrorIds(), ["5"]);
});

test("an unknown collection is rejected before any write", options, async () => {
  await assert.rejects(
    () => reconcileDocument(stubPayload([]), "not-a-collection", "1"),
    /Unsupported content mirror collection/,
  );
});
