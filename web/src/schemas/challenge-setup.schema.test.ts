import * as assert from "node:assert/strict";
import { test } from "node:test";
import { stage2AnswersSchema } from "./challenge-setup.schema";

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
