import * as assert from "node:assert/strict";
import { test } from "node:test";
import type { ChallengeSetupStatus } from "../../schemas/challenge-setup.schema";
import {
  findResumeIndex,
  hydrateStage2Answers,
  isStage2FieldValid,
  stage2StepPayload,
} from "./stage2-hydration";

type SavedAnswers = ChallengeSetupStatus["answers"];

const emptySaved: SavedAnswers = {
  platforms: null,
  primaryPlatform: null,
  postingGoal: null,
  weeklyCommitment: null,
  availableDays: null,
  sawTestimonial: null,
  nicheDefined: null,
  contentType: null,
  followerRange: null,
  instagramConnected: null,
  milestone: null,
};

test("a single saved platform does not stand in for an unanswered primary", () => {
  const answers = hydrateStage2Answers({
    ...emptySaved,
    platforms: ["Instagram"],
  });

  // Inferring it here is what let the flow resume past the step that saves it,
  // leaving the column null and completion refusing a user with nothing left
  // to answer.
  assert.equal(answers.primaryPlatform, undefined);
  assert.equal(findResumeIndex(answers), 1);
});

test("a saved primary hydrates and resume moves past it", () => {
  const answers = hydrateStage2Answers({
    ...emptySaved,
    platforms: ["Instagram", "YouTube"],
    primaryPlatform: "Instagram",
  });

  assert.equal(answers.primaryPlatform, "Instagram");
  assert.equal(findResumeIndex(answers), 2);
});

test("a stored primary outside the saved platforms is not treated as answered", () => {
  const answers = hydrateStage2Answers({
    ...emptySaved,
    platforms: ["TikTok", "YouTube"],
    primaryPlatform: "Instagram",
  });

  assert.equal(isStage2FieldValid("primaryPlatform", answers), false);
  assert.equal(findResumeIndex(answers), 1);
});

test("an ordinary step sends only its own field", () => {
  assert.deepEqual(stage2StepPayload("postingGoal", "Daily", {}), {
    postingGoal: "Daily",
  });
});

test("narrowing the platforms clears a primary they no longer contain", () => {
  assert.deepEqual(
    stage2StepPayload("platforms", ["TikTok"], {
      platforms: ["Instagram", "TikTok"],
      primaryPlatform: "Instagram",
    }),
    { platforms: ["TikTok"], primaryPlatform: null },
  );
});

test("a still-valid primary survives a platforms change", () => {
  assert.deepEqual(
    stage2StepPayload("platforms", ["Instagram", "YouTube"], {
      platforms: ["Instagram"],
      primaryPlatform: "Instagram",
    }),
    { platforms: ["Instagram", "YouTube"] },
  );
});

test("an unanswered field is never written as an explicit null", () => {
  // `primaryPlatform` defaults to null in the schema, so passing an undefined
  // answer through would post a null and erase whatever the server holds.
  assert.deepEqual(stage2StepPayload("primaryPlatform", undefined, {}), {});
});
