import * as assert from "node:assert/strict";
import { test } from "node:test";
import { eventNameTokens } from "@contentual/content-engine-vocabulary";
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

// beginProgramme() now owns a transaction, so the fakes have to model one. The
// harness records when the callback starts and when the transaction resolves,
// which is what lets the tests assert the ordering guarantee that matters: the
// evaluator is never reached while the programme-start transaction is open.
interface HarnessOptions {
  setup: ChallengeSetupEntity | null;
  profile?: Record<string, unknown> | null;
  // 0 models losing the idempotency race: another request already started.
  affected?: number;
  winner?: ChallengeSetupEntity | null;
  emitFails?: string;
  dispatchFails?: string;
}

function transactionHarness(options: HarnessOptions) {
  const emitted: { eventId: string; eventName: string; payload: unknown }[] = [];
  const dispatched: string[] = [];
  let transactionOpen = false;
  let dispatchSawOpenTransaction = false;
  let updateExecuted = false;

  const manager = {
    findOneBy: async (entity: { name?: string }) => {
      // The service reads the setup, then the profile, then — only after a lost
      // race — reloads the winner. They are told apart by the entity asked for
      // and by whether the conditional update has already run.
      if ((entity?.name ?? "").includes("Profile")) {
        return options.profile ?? null;
      }
      return updateExecuted ? (options.winner ?? null) : options.setup;
    },
    createQueryBuilder: () => {
      const builder = {
        update: () => builder,
        set: () => builder,
        where: () => builder,
        andWhere: () => builder,
        execute: async () => {
          updateExecuted = true;
          return { affected: options.affected ?? 1 };
        },
      };
      return builder;
    },
  };

  const dataSource = {
    transaction: async (work: (manager: unknown) => Promise<unknown>) => {
      transactionOpen = true;
      try {
        return await work(manager);
      } finally {
        transactionOpen = false;
      }
    },
  };

  const emitter = {
    emit: async (
      _manager: unknown,
      input: { eventId: string; eventName: string; payload: unknown },
    ) => {
      if (options.emitFails) {
        throw new Error(options.emitFails);
      }
      emitted.push(input);
      return { id: input.eventId };
    },
  };

  const dispatcher = {
    dispatch: async (eventId: string) => {
      // The assertion this harness exists for: rule evaluation must never run
      // while the fact transaction is still open.
      if (transactionOpen) {
        dispatchSawOpenTransaction = true;
      }
      dispatched.push(eventId);
      if (options.dispatchFails) {
        throw new Error(options.dispatchFails);
      }
      return { eventId, delivered: true };
    },
  };

  return {
    dataSource,
    emitter,
    dispatcher,
    emitted,
    dispatched,
    get dispatchSawOpenTransaction() {
      return dispatchSawOpenTransaction;
    },
  };
}

function beginProgrammeService(harness: ReturnType<typeof transactionHarness>) {
  return new ChallengeSetupService(
    {} as never,
    {} as never,
    { match: () => programmeContent[0] } as never,
    harness.dataSource as never,
    harness.emitter as never,
    harness.dispatcher as never,
  );
}

// Stage 2 saving and matching emit no events, so these paths get dependencies
// that fail loudly if they are ever reached.
function unusedEventDependencies(): [never, never, never] {
  const unreachable = (name: string) => () => {
    throw new Error(`${name} must not be used on this path`);
  };

  return [
    { transaction: unreachable("dataSource.transaction") },
    { emit: unreachable("eventEmitter.emit") },
    { dispatch: unreachable("eventDispatcher.dispatch") },
  ] as unknown as [never, never, never];
}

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
    ...unusedEventDependencies(),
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
    ...unusedEventDependencies(),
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
    ...unusedEventDependencies(),
  );

  await assert.rejects(
    () => service.completeStage2(user),
    /matcher unavailable/,
  );
  assert.equal(completionWrites, 0);
  assert.equal(setup.setupCompletedAt, null);
  assert.equal(setup.assignedProgrammeId, null);
});

function startedSetup(overrides: Partial<ChallengeSetupEntity> = {}) {
  return {
    ...completeAnswers(),
    setupCompletedAt: new Date("2026-07-01T00:00:00.000Z"),
    assignedProgrammeId: "30-day-foundation",
    programmeAssignedAt: new Date("2026-07-01T00:00:00.000Z"),
    ...overrides,
  } as ChallengeSetupEntity;
}

test("the first begin emits programme.started once and dispatches after commit", async () => {
  const harness = transactionHarness({
    setup: startedSetup(),
    profile: { timezone: "Africa/Lagos" },
  });

  const status = await beginProgrammeService(harness).beginProgramme(user);

  assert.deepEqual(harness.emitted, [
    {
      eventId: "programme.started:user-1:30-day-foundation",
      eventName: eventNameTokens.programmeStarted,
      payload: {
        userId: "user-1",
        programmeId: "30-day-foundation",
      },
    },
  ]);
  assert.deepEqual(harness.dispatched, [
    "programme.started:user-1:30-day-foundation",
  ]);
  assert.equal(
    harness.dispatchSawOpenTransaction,
    false,
    "the evaluator must never be reached inside the fact transaction",
  );

  // The HTTP contract is unchanged by the event work.
  assert.equal(status.programmeStarted, true);
  assert.equal(status.setupCompleted, true);
  assert.equal(status.assignedProgramme?.id, "30-day-foundation");
  assert.ok(status.day1ScheduledFor);
  assert.equal(status.answers.instagramConnected, false);
});

test("an already-started programme emits and dispatches nothing", async () => {
  const harness = transactionHarness({
    setup: startedSetup({
      programmeStartedAt: new Date("2026-07-02T00:00:00.000Z"),
      day1ScheduledFor: new Date("2026-07-03T00:00:00.000Z"),
    }),
    profile: { timezone: "Africa/Lagos" },
  });

  const status = await beginProgrammeService(harness).beginProgramme(user);

  assert.deepEqual(harness.emitted, []);
  assert.deepEqual(harness.dispatched, []);
  assert.equal(status.programmeStarted, true);
  assert.equal(
    status.day1ScheduledFor,
    "2026-07-03T00:00:00.000Z",
    "a repeat begin must not reschedule Day 1",
  );
});

test("losing the start race emits nothing and returns the winner's state", async () => {
  const winner = startedSetup({
    programmeStartedAt: new Date("2026-07-02T00:00:00.000Z"),
    day1ScheduledFor: new Date("2026-07-03T00:00:00.000Z"),
  });
  const harness = transactionHarness({
    setup: startedSetup(),
    profile: { timezone: "Africa/Lagos" },
    affected: 0,
    winner,
  });

  const status = await beginProgrammeService(harness).beginProgramme(user);

  assert.deepEqual(harness.emitted, []);
  assert.deepEqual(harness.dispatched, []);
  assert.equal(status.programmeStarted, true);
  assert.equal(status.day1ScheduledFor, "2026-07-03T00:00:00.000Z");
});

test("a failed emit rejects the begin so the start update rolls back", async () => {
  const harness = transactionHarness({
    setup: startedSetup(),
    profile: { timezone: "Africa/Lagos" },
    emitFails: "outbox unavailable",
  });

  await assert.rejects(
    () => beginProgrammeService(harness).beginProgramme(user),
    /outbox unavailable/,
  );
  // The rejection propagates out of the transaction callback, which is what
  // makes the conditional update roll back with the event.
  assert.deepEqual(harness.dispatched, []);
});

test("a failed dispatch leaves the committed start reported as successful", async () => {
  const harness = transactionHarness({
    setup: startedSetup(),
    profile: { timezone: "Africa/Lagos" },
    dispatchFails: "evaluator is not registered",
  });

  const status = await beginProgrammeService(harness).beginProgramme(user);

  // The event is durable and pending; the programme really did start, so
  // reporting a failure to the caller would be a lie.
  assert.equal(harness.emitted.length, 1);
  assert.deepEqual(harness.dispatched, [
    "programme.started:user-1:30-day-foundation",
  ]);
  assert.equal(status.programmeStarted, true);
  assert.equal(status.assignedProgramme?.id, "30-day-foundation");
});

test("saving the Stage 2 Instagram mock never emits a Content Engine event", async () => {
  const setup = completeAnswers();
  const harness = transactionHarness({ setup });
  const service = new ChallengeSetupService(
    {
      upsert: async () => undefined,
      findOneBy: async () => ({ ...setup, instagramConnected: true }),
    } as never,
    {} as never,
    { match: () => programmeContent[0] } as never,
    harness.dataSource as never,
    harness.emitter as never,
    harness.dispatcher as never,
  );

  const status = await service.saveStage2Answers(user, {
    instagramConnected: true,
  });

  // instagramConnected is a questionnaire answer, not a platform connection.
  // platform.connected belongs to the Instagram integration's own write path.
  assert.equal(status.answers.instagramConnected, true);
  assert.deepEqual(harness.emitted, []);
  assert.deepEqual(harness.dispatched, []);
});
