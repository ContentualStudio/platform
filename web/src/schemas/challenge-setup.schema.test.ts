import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  stage2AnswersSchema,
  stage2PartialAnswersSchema,
} from "./challenge-setup.schema";

test("web validation rejects more than two focus platforms", () => {
  const result = stage2AnswersSchema.safeParse({
    platforms: ["Instagram", "TikTok", "YouTube"],
    postingGoal: "Daily",
    weeklyCommitment: 3,
    nicheDefined: "Partially",
    contentType: "Educational",
    followerRange: "101–500",
    instagramConnected: false,
    milestone: "",
  });

  assert.equal(result.success, false);
});

test("web can save two platforms before asking which one is primary", () => {
  assert.equal(
    stage2PartialAnswersSchema.safeParse({
      platforms: ["Instagram", "TikTok"],
    }).success,
    true,
  );
});
