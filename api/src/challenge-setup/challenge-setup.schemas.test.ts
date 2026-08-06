import * as assert from "node:assert/strict";
import { test } from "node:test";
import { stage2AnswersSchema } from "./challenge-setup.schemas";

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
