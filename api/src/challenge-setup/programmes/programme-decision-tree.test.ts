import * as assert from "node:assert/strict";
import { test } from "node:test";
import { createDecisionTree } from "./programme-decision-tree";

// The tree under test is deliberately domain-independent, so these fixtures use
// a trivial input type and clearly test-only slugs. Neither `test-programme-a`
// nor `test-programme-b` may ever appear in production matching configuration.
interface Signal {
  tier: string;
}

const catchAll = { leafId: "fallback", programmeSlug: "test-programme-a" };

function tree(branches: Array<{ leafId: string; programmeSlug: string; matches: (signal: Signal) => boolean }>) {
  return createDecisionTree<Signal>({
    version: "test-v1",
    branches,
    catchAll,
  });
}

test("the first matching branch wins by array order", () => {
  const result = tree([
    {
      leafId: "premium",
      programmeSlug: "test-programme-b",
      matches: (signal) => signal.tier === "premium",
    },
    {
      leafId: "any-tier",
      programmeSlug: "test-programme-a",
      matches: () => true,
    },
  ]).evaluate({ tier: "premium" });

  assert.deepEqual(result, {
    programmeSlug: "test-programme-b",
    algorithmVersion: "test-v1",
    leafId: "premium",
  });
});

test("a non-matching branch is skipped in favour of a later match", () => {
  const evaluated: string[] = [];
  const result = tree([
    {
      leafId: "premium",
      programmeSlug: "test-programme-b",
      matches: (signal) => {
        evaluated.push("premium");
        return signal.tier === "premium";
      },
    },
    {
      leafId: "free",
      programmeSlug: "test-programme-a",
      matches: (signal) => {
        evaluated.push("free");
        return signal.tier === "free";
      },
    },
  ]).evaluate({ tier: "free" });

  assert.equal(result.leafId, "free");
  assert.deepEqual(evaluated, ["premium", "free"]);
});

test("the explicit catch-all answers when no conditional branch matches", () => {
  const result = tree([
    {
      leafId: "premium",
      programmeSlug: "test-programme-b",
      matches: (signal) => signal.tier === "premium",
    },
  ]).evaluate({ tier: "free" });

  assert.deepEqual(result, {
    programmeSlug: "test-programme-a",
    algorithmVersion: "test-v1",
    leafId: "fallback",
  });
});

test("a tree with no conditional branches always returns the catch-all", () => {
  const empty = tree([]);

  assert.equal(empty.evaluate({ tier: "premium" }).leafId, "fallback");
  assert.equal(empty.evaluate({ tier: "free" }).leafId, "fallback");
});

test("the tree exposes its version alongside the selected leaf and slug", () => {
  const result = tree([]).evaluate({ tier: "free" });

  assert.equal(result.algorithmVersion, "test-v1");
  assert.equal(result.leafId, "fallback");
  assert.equal(result.programmeSlug, "test-programme-a");
});

test("construction rejects a duplicate leaf ID", () => {
  assert.throws(
    () =>
      createDecisionTree<Signal>({
        version: "test-v1",
        branches: [
          {
            leafId: "fallback",
            programmeSlug: "test-programme-b",
            matches: () => false,
          },
        ],
        catchAll,
      }),
    /duplicate leaf id/i,
  );
});

test("construction rejects a blank leaf ID", () => {
  assert.throws(
    () =>
      createDecisionTree<Signal>({
        version: "test-v1",
        branches: [
          { leafId: "  ", programmeSlug: "test-programme-b", matches: () => false },
        ],
        catchAll,
      }),
    /leaf id/i,
  );
});

test("construction rejects a blank programme slug", () => {
  assert.throws(
    () =>
      createDecisionTree<Signal>({
        version: "test-v1",
        branches: [],
        catchAll: { leafId: "fallback", programmeSlug: "" },
      }),
    /programme slug/i,
  );
});

test("construction rejects an empty version", () => {
  assert.throws(
    () =>
      createDecisionTree<Signal>({
        version: "  ",
        branches: [],
        catchAll,
      }),
    /version/i,
  );
});

test("the configured branch order is immutable once the tree is built", () => {
  const branches = [
    {
      leafId: "premium",
      programmeSlug: "test-programme-b",
      matches: (signal: Signal) => signal.tier === "premium",
    },
  ];
  const built = createDecisionTree<Signal>({
    version: "test-v1",
    branches,
    catchAll,
  });

  // Mutating the array the caller passed in must not re-order live matching.
  branches.length = 0;

  assert.equal(built.evaluate({ tier: "premium" }).leafId, "premium");
});
