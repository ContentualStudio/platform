import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  stage1AnswersSchema,
  stage1PartialAnswersSchema,
} from "./profile.schemas";

const validAnswers = {
  name: "James",
  userType: "Independent Creator",
  region: "United States",
  timezone: "America/New_York",
  platforms: ["Instagram", "TikTok"],
  experienceLevel: "Just getting started (0 to 3 months)",
  postingFrequency: "Daily",
  mainGoal: "Grow my audience",
  biggestChallenge: "Staying consistent",
};

test("stage1AnswersSchema accepts a fully answered submission", () => {
  assert.deepEqual(stage1AnswersSchema.parse(validAnswers), validAnswers);
});

test("stage1AnswersSchema rejects an unrecognized timezone", () => {
  assert.throws(() =>
    stage1AnswersSchema.parse({
      ...validAnswers,
      timezone: "Not/A_Zone",
    }),
  );
});

test("stage1AnswersSchema rejects an empty platforms selection", () => {
  assert.throws(() =>
    stage1AnswersSchema.parse({
      ...validAnswers,
      platforms: [],
    }),
  );
});

test("stage1AnswersSchema rejects an out-of-enum single-select value", () => {
  assert.throws(() =>
    stage1AnswersSchema.parse({
      ...validAnswers,
      userType: "Astronaut",
    }),
  );
});

test("stage1PartialAnswersSchema accepts a single answered field", () => {
  assert.deepEqual(stage1PartialAnswersSchema.parse({ name: "James" }), {
    name: "James",
  });
});

test("stage1PartialAnswersSchema accepts an empty object", () => {
  assert.deepEqual(stage1PartialAnswersSchema.parse({}), {});
});

test("stage1PartialAnswersSchema still validates a field's value when present", () => {
  assert.throws(() =>
    stage1PartialAnswersSchema.parse({ userType: "Astronaut" }),
  );
  assert.throws(() =>
    stage1PartialAnswersSchema.parse({ timezone: "Not/A_Zone" }),
  );
});
