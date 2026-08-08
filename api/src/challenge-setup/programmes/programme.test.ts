import * as assert from "node:assert/strict";
import { test } from "node:test";
import { matchProgramme } from "./programme-matcher";
import { scheduleDayOne } from "./schedule";

test("matcher steers low-commitment beginners to the jumpstart", () => {
  const programme = matchProgramme({
    weeklyCommitment: 3,
    followerRange: "0–100",
    nicheDefined: "Not yet",
  });

  assert.equal(programme.id, "15-day-jumpstart");
});

test("matcher steers high-commitment large accounts to growth", () => {
  const programme = matchProgramme({
    weeklyCommitment: 7,
    followerRange: "10,000+",
    nicheDefined: "Yes",
  });

  assert.equal(programme.id, "30-day-growth");
});

test("matcher always returns a programme (never fails to assign)", () => {
  const programme = matchProgramme({
    weeklyCommitment: 1,
    followerRange: "not-a-real-range",
    nicheDefined: "???",
  });

  assert.ok(programme.id);
});

test("matcher assigns First Take to a complete beginner who has not posted intentionally", () => {
  const programme = matchProgramme({
    stage1: {
      userType: "Creator",
      region: "Nigeria",
      timezone: "Africa/Lagos",
      platforms: ["Instagram"],
      experienceLevel: "Just getting started (0–3 months)",
      postingFrequency: "Rarely",
      mainGoal: "Start creating",
      biggestChallenge: "Fear of being seen",
    },
    stage2: {
      platforms: ["Instagram"],
      postingGoal: "Just getting started",
      weeklyCommitment: 4,
      availableDays: ["Monday", "Wednesday", "Friday"],
      sawTestimonial: false,
      nicheDefined: "Not yet",
      contentType: "Personal Brand",
      followerRange: "0–100",
      instagramConnected: false,
      milestone: "Publish my first intentional post",
    },
  });

  assert.equal(programme.id, "first-take");
});

test("matcher keeps an experienced combined profile on the legacy catalogue", () => {
  const programme = matchProgramme({
    stage1: {
      userType: "Creator",
      region: "Nigeria",
      timezone: "Africa/Lagos",
      platforms: ["Instagram"],
      experienceLevel: "Intermediate",
      postingFrequency: "A few times a week",
      mainGoal: "Grow an audience",
      biggestChallenge: "Consistency",
    },
    stage2: {
      platforms: ["Instagram"],
      postingGoal: "Daily",
      weeklyCommitment: 5,
      availableDays: ["Monday", "Wednesday", "Friday"],
      sawTestimonial: true,
      nicheDefined: "Yes",
      contentType: "Educational",
      followerRange: "1,001–5,000",
      instagramConnected: false,
      milestone: "Publish consistently",
    },
  });

  assert.equal(programme.id, "30-day-foundation");
});

test("Day 1 is anchored to the start of the user's next local day", () => {
  // 2026-07-13T20:00:00Z is already 2026-07-14 in Sydney (UTC+10), so the
  // next local day is the 15th at local midnight = 2026-07-14T14:00:00Z.
  const now = new Date("2026-07-13T20:00:00Z");
  const day1 = scheduleDayOne(now, "Australia/Sydney");

  assert.equal(day1.toISOString(), "2026-07-14T14:00:00.000Z");
});

test("Day 1 respects a western timezone's own calendar day", () => {
  // Same instant is still 2026-07-13 13:00 in LA (UTC-7); next local day is
  // the 14th at local midnight = 2026-07-14T07:00:00Z.
  const now = new Date("2026-07-13T20:00:00Z");
  const day1 = scheduleDayOne(now, "America/Los_Angeles");

  assert.equal(day1.toISOString(), "2026-07-14T07:00:00.000Z");
});

test("Day 1 falls back cleanly to UTC", () => {
  const now = new Date("2026-07-13T20:00:00Z");
  const day1 = scheduleDayOne(now, "UTC");

  assert.equal(day1.toISOString(), "2026-07-14T00:00:00.000Z");
});
