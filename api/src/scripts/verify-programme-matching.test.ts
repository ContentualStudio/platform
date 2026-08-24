import * as assert from "node:assert/strict";
import { test } from "node:test";
import { createDecisionTree } from "../challenge-setup/programmes/programme-decision-tree";
import { verifyProgrammeMatching } from "./verify-programme-matching";

// The failure this guards against is a release where the tree can return a
// slug that has no published programme behind it. Users would answer every
// question correctly and then be handed a 500 on completion, so it has to be
// caught before deploy rather than by the first user through the door.
interface Signal {
  tier: string;
}

// Publication of arbitrary test slugs, with a record of what was asked. The
// real reader answers the same question against the mirror.
function published(slugs: string[]) {
  const available = new Set(slugs);
  const lookups: string[] = [];

  return {
    lookups,
    findProgramme: async (slug: string) => {
      lookups.push(slug);
      return available.has(slug) ? { slug } : undefined;
    },
  };
}

function treeOf(slugs: string[]) {
  const [catchAllSlug, ...branchSlugs] = slugs;

  return createDecisionTree<Signal>({
    version: "test-v1",
    branches: branchSlugs.map((slug, index) => ({
      leafId: `branch-${index}`,
      programmeSlug: slug,
      matches: () => false,
    })),
    catchAll: { leafId: "fallback", programmeSlug: catchAllSlug },
  });
}

test("every configured slug is reported when all are published", async () => {
  const report = await verifyProgrammeMatching(
    treeOf(["test-programme-a", "test-programme-b"]),
    published(["test-programme-a", "test-programme-b"]),
  );

  assert.equal(report.ok, true);
  assert.deepEqual(report.missing, []);
  assert.deepEqual(report.checked.sort(), [
    "test-programme-a",
    "test-programme-b",
  ]);
  assert.equal(report.algorithmVersion, "test-v1");
});

test("the catch-all slug is checked even with no conditional branches", async () => {
  const content = published(["test-programme-a"]);

  const report = await verifyProgrammeMatching(
    treeOf(["test-programme-a"]),
    content,
  );

  assert.equal(report.ok, true);
  assert.deepEqual(content.lookups, ["test-programme-a"]);
});

test("every missing slug is listed, not just the first", async () => {
  const report = await verifyProgrammeMatching(
    treeOf(["test-programme-a", "test-programme-b", "test-programme-c"]),
    published(["test-programme-b"]),
  );

  assert.equal(report.ok, false);
  assert.deepEqual(report.missing.sort(), [
    "test-programme-a",
    "test-programme-c",
  ]);
});

test("a duplicated slug is checked once", async () => {
  const content = published(["test-programme-a"]);

  await verifyProgrammeMatching(
    treeOf(["test-programme-a", "test-programme-a"]),
    content,
  );

  assert.deepEqual(content.lookups, ["test-programme-a"]);
});

test("verification performs no writes", async () => {
  const statements: string[] = [];
  const writeRefusingReader = {
    findProgramme: async (slug: string) => {
      statements.push(slug);
      return { slug };
    },
  };

  await verifyProgrammeMatching(
    treeOf(["test-programme-a"]),
    writeRefusingReader,
  );

  // The reader is the only collaborator the verifier has, and its single
  // method is a SELECT — there is no write path to take by accident.
  assert.deepEqual(statements, ["test-programme-a"]);
});
