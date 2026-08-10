import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatFollowerDelta,
  toDashboardAnalyticsState,
} from "./analytics-snapshot";

test("a disconnected response produces a connect state without metrics", () => {
  assert.deepEqual(
    toDashboardAnalyticsState({ connected: false, snapshot: null }),
    { kind: "disconnected" },
  );
});

test("a connected response with no snapshot produces a neutral history state", () => {
  assert.deepEqual(
    toDashboardAnalyticsState({ connected: true, snapshot: null }),
    { kind: "no-history" },
  );
});

test("a snapshot response preserves the current value and signed delta", () => {
  assert.deepEqual(
    toDashboardAnalyticsState({
      connected: true,
      snapshot: {
        connectedSince: "2025-10-01T12:00:00.000Z",
        followerDeltaWeek: -25,
        followers: 975,
      },
    }),
    {
      kind: "ready",
      snapshot: {
        connectedSince: "2025-10-01T12:00:00.000Z",
        followerDeltaWeek: -25,
        followers: 975,
      },
    },
  );
});

test("follower delta formatting communicates positive, negative, and flat trends", () => {
  assert.equal(formatFollowerDelta(250), "+250 this week");
  assert.equal(formatFollowerDelta(-25), "-25 this week");
  assert.equal(formatFollowerDelta(0), "No change this week");
});
