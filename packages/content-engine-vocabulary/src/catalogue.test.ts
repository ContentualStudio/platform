import assert from "node:assert/strict";
import test from "node:test";

import {
  contentEngineCatalogue,
  dedupeScopes,
  effectTypes,
  eventNames,
  eventPayloadSchemas,
  operators,
  userAttributeNames,
} from "./catalogue";

test("exports the exact closed v1 tokens", () => {
  assert.deepEqual(eventNames, [
    "task.completed",
    "task.skipped",
    "programme.started",
    "programme.completed",
    "programme.count_reached",
    "streak.reached",
    "streak.broken",
    "streak.resumed",
    "week.completed",
    "level.changed",
    "platform.connected",
    "follower.milestone",
  ]);
  assert.deepEqual(operators, ["eq", "neq", "in", "gte", "lte"]);
  assert.deepEqual(effectTypes, [
    "suggest_programme",
    "unlock_programme",
    "prompt_call",
    "award_badge",
    "in-app-message",
    "grant_call",
  ]);
  assert.deepEqual(dedupeScopes, [
    "once_per_user",
    "once_per_user_per_programme",
    "every_time",
  ]);
  assert.deepEqual(userAttributeNames, [
    "subscription_status",
    "user_type",
    "experience_level",
    "is_founding_creator",
    "lifetime_task_completions",
    "programmes_completed",
  ]);
});

test("marks only grant_call as author-time rejected", () => {
  const rejected = Object.entries(contentEngineCatalogue.effects)
    .filter(([, definition]) => !definition.authorTimeAllowed)
    .map(([name]) => name);

  assert.deepEqual(rejected, ["grant_call"]);
});

test("defines a strict payload schema for every event", () => {
  const validPayloads = {
    "task.completed": {
      userId: "user-1",
      programmeId: "programme-1",
      taskId: "task-1",
      contentType: "video",
    },
    "task.skipped": {
      userId: "user-1",
      programmeId: "programme-1",
      taskId: "task-1",
      consecutiveSkipCount: 2,
    },
    "programme.started": { userId: "user-1", programmeId: "programme-1" },
    "programme.completed": { userId: "user-1", programmeId: "programme-1" },
    "programme.count_reached": { userId: "user-1", count: 3 },
    "streak.reached": { userId: "user-1", streakLength: 7 },
    "streak.broken": { userId: "user-1", priorLength: 6 },
    "streak.resumed": { userId: "user-1" },
    "week.completed": {
      userId: "user-1",
      programmeId: "programme-1",
      weekIndex: 2,
    },
    "level.changed": {
      userId: "user-1",
      newLevel: "Gold",
      previousLevel: "Silver",
    },
    "platform.connected": { userId: "user-1", platform: "instagram" },
    "follower.milestone": {
      userId: "user-1",
      tier: 1000,
      followerCount: 1042,
    },
  } as const;

  for (const eventName of eventNames) {
    const schema = eventPayloadSchemas[eventName];
    assert.equal(schema.safeParse(validPayloads[eventName]).success, true, eventName);
    assert.equal(
      schema.safeParse({ ...validPayloads[eventName], invented: true }).success,
      false,
      `${eventName} must reject unknown fields`,
    );
  }
});

test("catalogue exposes readable field types for every event", () => {
  assert.deepEqual(contentEngineCatalogue.events["task.skipped"].fields, {
    userId: { type: "string" },
    programmeId: { type: "string" },
    taskId: { type: "string" },
    consecutiveSkipCount: { type: "number" },
  });
  assert.equal(
    contentEngineCatalogue.events["follower.milestone"].fields.followerCount.type,
    "number",
  );
  assert.equal(
    contentEngineCatalogue.events["level.changed"].fields.newLevel.type,
    "string",
  );
});
