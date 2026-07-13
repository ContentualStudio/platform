import * as assert from "node:assert/strict";
import { test } from "node:test";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import { ChallengeSetupService } from "./challenge-setup.service";
import type { ChallengeSetupEntity } from "./entities/challenge-setup.entity";
import { programmeContent } from "./programmes/programme-content";

const user: AuthenticatedUser = {
  id: "user-1",
  email: "creator@example.com",
  image: null,
  name: "Creator",
  onboardingCompleted: true,
};

function completeAnswers(): ChallengeSetupEntity {
  return {
    userId: user.id,
    platforms: ["Instagram"],
    postingGoal: "Daily",
    weeklyCommitment: 5,
    nicheDefined: "Yes",
    contentType: "Educational",
    followerRange: "1,001–5,000",
    instagramConnected: false,
    milestone: "Publish consistently",
    setupCompletedAt: null,
    assignedProgrammeId: null,
    programmeStartedAt: null,
    day1ScheduledFor: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as ChallengeSetupEntity;
}

test("saving an individual Stage 2 answer never completes or assigns", async () => {
  const setup = completeAnswers();
  let assignmentWrites = 0;
  const setupRepository = {
    upsert: async () => undefined,
    findOneBy: async () => setup,
    update: async () => {
      assignmentWrites += 1;
    },
  };

  const service = new ChallengeSetupService(
    setupRepository as never,
    {} as never,
    { match: () => programmeContent[0] } as never,
  );

  const status = await service.saveStage2Answers(user, {
    followerRange: setup.followerRange as "1,001–5,000",
  });

  assert.equal(assignmentWrites, 0);
  assert.equal(status.setupCompleted, false);
  assert.equal(status.assignedProgramme, null);
});

test("final submission matches with combined Stage 1 and Stage 2 answers", async () => {
  const setup = completeAnswers();
  const profile = {
    userId: user.id,
    userType: "Creator",
    region: "Nigeria",
    timezone: "Africa/Lagos",
    platforms: ["Instagram"],
    experienceLevel: "Intermediate",
    postingFrequency: "A few times a week",
    mainGoal: "Grow an audience",
    biggestChallenge: "Consistency",
  };
  let matcherInput: unknown;
  let completionWrite: Record<string, unknown> | undefined;
  const setupRepository = {
    findOneBy: async () => setup,
    update: async (_criteria: unknown, values: Record<string, unknown>) => {
      completionWrite = values;
      Object.assign(setup, values);
    },
  };
  const profileRepository = { findOneBy: async () => profile };
  const matcher = {
    match: (input: unknown) => {
      matcherInput = input;
      return programmeContent[1];
    },
  };
  const service = new ChallengeSetupService(
    setupRepository as never,
    profileRepository as never,
    matcher as never,
  );

  const status = await service.completeStage2(user);

  assert.deepEqual(matcherInput, {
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
      nicheDefined: "Yes",
      contentType: "Educational",
      followerRange: "1,001–5,000",
      instagramConnected: false,
      milestone: "Publish consistently",
    },
  });
  assert.ok(completionWrite?.setupCompletedAt instanceof Date);
  assert.ok(completionWrite?.programmeAssignedAt instanceof Date);
  assert.equal(completionWrite?.assignedProgrammeId, "30-day-foundation");
  assert.equal(status.setupCompleted, true);
  assert.equal(status.assignedProgramme?.id, "30-day-foundation");
});

test("failed matching preserves answers without recording completion", async () => {
  const setup = completeAnswers();
  let completionWrites = 0;
  const service = new ChallengeSetupService(
    {
      findOneBy: async () => setup,
      update: async () => {
        completionWrites += 1;
      },
    } as never,
    {
      findOneBy: async () => ({
        userId: user.id,
        userType: "Creator",
        region: "Nigeria",
        timezone: "Africa/Lagos",
        platforms: ["Instagram"],
        experienceLevel: "Intermediate",
        postingFrequency: "Daily",
        mainGoal: "Grow",
        biggestChallenge: "Consistency",
      }),
    } as never,
    {
      match: () => {
        throw new Error("matcher unavailable");
      },
    } as never,
  );

  await assert.rejects(
    () => service.completeStage2(user),
    /matcher unavailable/,
  );
  assert.equal(completionWrites, 0);
  assert.equal(setup.setupCompletedAt, null);
  assert.equal(setup.assignedProgrammeId, null);
});
