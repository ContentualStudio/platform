import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  followerGrowthResponseSchema,
  growthChange,
  growthWindowPoints,
  type ConnectedFollowerGrowth,
} from "./follower-growth";

const growth: ConnectedFollowerGrowth = {
  connected: true,
  today: "2026-10-31",
  points: [
    { date: "2026-08-01", followers: 800 },
    { date: "2026-10-01", followers: 1_000 },
    { date: "2026-10-02", followers: 1_020 },
    { date: "2026-10-25", followers: 1_150 },
    { date: "2026-10-31", followers: 1_200 },
  ],
};

test("a window counts back from the user's today, today included", () => {
  assert.deepEqual(growthWindowPoints(growth, 7), [
    { day: "Oct 25", value: 1_150 },
    { day: "Oct 31", value: 1_200 },
  ]);
  // 30 days ending Oct 31 starts on Oct 2, so Oct 1 falls outside.
  assert.deepEqual(
    growthWindowPoints(growth, 30).map((point) => point.value),
    [1_020, 1_150, 1_200],
  );
  // 90 days ending Oct 31 starts on Aug 3, so Aug 1 falls outside.
  assert.equal(growthWindowPoints(growth, 90).length, 4);
});

test("day labels never shift with the viewer's timezone", () => {
  const [point] = growthWindowPoints(
    { connected: true, today: "2026-01-01", points: [{ date: "2026-01-01", followers: 1 }] },
    7,
  );
  assert.equal(point?.day, "Jan 1");
});

test("the change is the latest in-window value minus the earliest", () => {
  assert.deepEqual(
    growthChange([
      { day: "Oct 1", value: 1_000 },
      { day: "Oct 31", value: 1_200 },
    ]),
    { change: 200, percent: 20 },
  );
  assert.deepEqual(growthChange([{ day: "Oct 1", value: 500 }]), {
    change: 0,
    percent: 0,
  });
  assert.deepEqual(growthChange([]), { change: 0, percent: 0 });
});

test("the response schema rejects a malformed or impossible date", () => {
  for (const today of ["31/10/2026", "2026-13-45"]) {
    assert.throws(() =>
      followerGrowthResponseSchema.parse({ connected: true, today, points: [] }),
    );
  }
});

test("a disconnected response carries no history", () => {
  assert.deepEqual(followerGrowthResponseSchema.parse({ connected: false }), {
    connected: false,
  });
  assert.throws(() =>
    followerGrowthResponseSchema.parse({ connected: false, today: "2026-10-31" }),
  );
});
