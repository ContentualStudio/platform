import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  stage2AnswersSchema,
  stage2PartialAnswersSchema,
} from "./challenge-setup.schemas";

const validAnswers = {
  platforms: ["Instagram"],
  postingGoal: "Daily",
  weeklyCommitment: 5,
  availableDays: ["Monday", "Wednesday", "Friday"],
  sawTestimonial: true,
  nicheDefined: "Yes",
  contentType: "Educational",
  followerRange: "1,001–5,000",
  instagramConnected: false,
  milestone: "",
} as const;

test("Stage 2 rejects more than two focus platforms", () => {
  const result = stage2AnswersSchema.safeParse({
    ...validAnswers,
    platforms: ["Instagram", "TikTok", "YouTube"],
  });

  assert.equal(result.success, false);
});

test("Instagram connection and milestone remain optional for completion", () => {
  assert.equal(stage2AnswersSchema.safeParse(validAnswers).success, true);
});

test("two focus platforms require an explicit primary platform", () => {
  const result = stage2AnswersSchema.safeParse({
    ...validAnswers,
    platforms: ["Instagram", "TikTok"],
  });

  assert.equal(result.success, false);
  assert.equal(
    result.success ? undefined : result.error.issues[0]?.path[0],
    "primaryPlatform",
  );
});

test("saving two platforms succeeds before the next step collects their primary", () => {
  assert.equal(
    stage2PartialAnswersSchema.safeParse({
      platforms: ["Instagram", "TikTok"],
    }).success,
    true,
  );
});

test("an explicit primary platform must be one of the selected platforms", () => {
  assert.equal(
    stage2AnswersSchema.safeParse({
      ...validAnswers,
      platforms: ["Instagram", "TikTok"],
      primaryPlatform: "TikTok",
    }).success,
    true,
  );
  assert.equal(
    stage2AnswersSchema.safeParse({
      ...validAnswers,
      platforms: ["Instagram", "TikTok"],
      primaryPlatform: "YouTube",
    }).success,
    false,
  );
});
