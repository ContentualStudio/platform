import * as assert from "node:assert/strict";
import { test } from "node:test";
import { eventNameTokens } from "@contentual/content-engine-vocabulary";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import {
  createTransactionHarness,
  fakeDispatcher,
  fakeEmitter,
  unreachable,
} from "../content-engine/testing/content-event-fakes";
import { ChallengeSetupService } from "./challenge-setup.service";
import type { ChallengeSetupEntity } from "./entities/challenge-setup.entity";
import { InMemoryProgrammeAvailability } from "./programmes/programme-availability.repository.testing";

const user: AuthenticatedUser = {
  id: "user-1",
  email: "creator@example.com",
  image: null,
  name: "Creator",
  onboardingCompleted: true,
};

// beginProgramme() now owns a transaction, so the fakes have to model one. The
// shared harness records when the callback starts and when the transaction
// resolves, which is what lets the tests assert the ordering guarantee that
// matters: the evaluator is never reached while the programme-start
// transaction is open.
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

  const harness = createTransactionHarness(manager);
  const emitter = fakeEmitter({ failWith: options.emitFails });
  const dispatcher = fakeDispatcher({
    isTransactionOpen: harness.isTransactionOpen,
    failFor: options.dispatchFails ? () => true : undefined,
  });

  return {
    dataSource: harness.dataSource,
    emitter,
    dispatcher,
    get emitted() {
      return emitter.emitted.map(({ eventId, eventName, payload }) => ({
        eventId,
        eventName,
        payload,
      }));
    },
    get dispatched() {
      return dispatcher.dispatched;
    },
    get dispatchSawOpenTransaction() {
      return dispatcher.sawOpenTransaction;
    },
  };
}

interface ServiceParts {
  setupRepository?: unknown;
  profileRepository?: unknown;
  matcher?: unknown;
  dataSource?: unknown;
  emitter?: unknown;
  dispatcher?: unknown;
  availability?: unknown;
}

// Single construction site so the constructor's shape is stated once. Anything
// a given test has no business reaching gets a dependency that throws.
function buildService(parts: ServiceParts) {
  return new ChallengeSetupService(
    (parts.setupRepository ?? {}) as never,
    (parts.profileRepository ?? {}) as never,
    (parts.matcher ?? {
      match: unreachable("matcher.match"),
    }) as never,
    (parts.dataSource ?? {
      transaction: unreachable("dataSource.transaction"),
    }) as never,
    (parts.emitter ?? { emit: unreachable("eventEmitter.emit") }) as never,
    (parts.dispatcher ?? {
      dispatch: unreachable("eventDispatcher.dispatch"),
    }) as never,
    (parts.availability ??
      new InMemoryProgrammeAvailability(["first-take"])) as never,
  );
}

function beginProgrammeService(harness: ReturnType<typeof transactionHarness>) {
  return buildService({
    matcher: { match: () => firstTakeMatch },
    dataSource: harness.dataSource,
    emitter: harness.emitter,
    dispatcher: harness.dispatcher,
  });
}

// A schema-valid Stage 1 profile row. `name` lives on the account, not the
// profile, so it is supplied from the authenticated user.
function completeProfile(overrides: Record<string, unknown> = {}) {
  return {
    userId: user.id,
    userType: "Independent Creator",
    region: "Nigeria",
    timezone: "Africa/Lagos",
    platforms: ["Instagram"],
    experienceLevel: "Intermediate (6 to 18 months)",
    postingFrequency: "A few times a week",
    mainGoal: "Grow my audience",
    biggestChallenge: "Staying consistent",
    ...overrides,
  };
}

const firstTakeMatch = {
  programmeSlug: "first-take",
  algorithmVersion: "phase-1-v1",
  leafId: "first-take-catch-all",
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

  const service = buildService({ setupRepository });

  const status = await service.saveStage2Answers(user, {
    followerRange: setup.followerRange as "1,001–5,000",
  });

  assert.equal(assignmentWrites, 0);
  assert.equal(status.setupCompleted, false);
  assert.equal(status.assignedProgramme, null);
});

test("final submission matches with combined Stage 1 and Stage 2 answers", async () => {
  const setup = completeAnswers();
  const profile = completeProfile();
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
      return firstTakeMatch;
    },
  };
  const service = buildService({ setupRepository, profileRepository, matcher });

  const status = await service.completeStage2(user);

  assert.deepEqual(matcherInput, {
    stage1: {
      name: "Creator",
      userType: "Independent Creator",
      region: "Nigeria",
      timezone: "Africa/Lagos",
      platforms: ["Instagram"],
      experienceLevel: "Intermediate (6 to 18 months)",
      postingFrequency: "A few times a week",
      mainGoal: "Grow my audience",
      biggestChallenge: "Staying consistent",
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
  assert.equal(completionWrite?.assignedProgrammeId, "first-take");
  assert.equal(status.setupCompleted, true);
});

test("failed matching preserves answers without recording completion", async () => {
  const setup = completeAnswers();
  let completionWrites = 0;
  const service = buildService({
    setupRepository: {
      findOneBy: async () => setup,
      update: async () => {
        completionWrites += 1;
      },
    },
    profileRepository: { findOneBy: async () => completeProfile() },
    matcher: {
      match: () => {
        throw new Error("matcher unavailable");
      },
    },
  });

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
  const service = buildService({
    setupRepository: {
      upsert: async () => undefined,
      findOneBy: async () => ({ ...setup, instagramConnected: true }),
    },
    matcher: { match: () => firstTakeMatch },
    dataSource: harness.dataSource,
    emitter: harness.emitter,
    dispatcher: harness.dispatcher,
  });

  const status = await service.saveStage2Answers(user, {
    instagramConnected: true,
  });

  // instagramConnected is a questionnaire answer, not a platform connection.
  // platform.connected belongs to the Instagram integration's own write path.
  assert.equal(status.answers.instagramConnected, true);
  assert.deepEqual(harness.emitted, []);
  assert.deepEqual(harness.dispatched, []);
});

// ── Both-stage validation before matching ──
//
// Every column feeding the matcher is nullable, and Stage 1 lives on a
// different table than Stage 2. A profile that was complete when Stage 2 was
// answered can be emptied afterwards, so completion re-validates both stages
// from storage. The point of these tests is the *ordering* guarantee: nothing
// downstream of validation — not the matcher, not the content reader — is
// reached with data that does not parse.

interface ValidationCase {
  name: string;
  setup: ChallengeSetupEntity | null;
  profile: Record<string, unknown> | null;
  user?: AuthenticatedUser;
  code: "INCOMPLETE_STAGE1" | "INCOMPLETE_STAGE2";
}

const validationCases: ValidationCase[] = [
  {
    name: "a user with no profile row at all",
    setup: completeAnswers(),
    profile: null,
    code: "INCOMPLETE_STAGE1",
  },
  {
    name: "a profile whose platforms were emptied after Stage 2",
    setup: completeAnswers(),
    profile: completeProfile({ platforms: null }),
    code: "INCOMPLETE_STAGE1",
  },
  {
    name: "a profile carrying a value the Stage 1 schema rejects",
    setup: completeAnswers(),
    profile: completeProfile({ userType: "Hobbyist" }),
    code: "INCOMPLETE_STAGE1",
  },
  {
    name: "an account with no name",
    setup: completeAnswers(),
    profile: completeProfile(),
    user: { ...user, name: "" },
    code: "INCOMPLETE_STAGE1",
  },
  {
    name: "a user with no challenge setup row at all",
    setup: null,
    profile: completeProfile(),
    code: "INCOMPLETE_STAGE2",
  },
  {
    name: "a setup whose follower range is still unanswered",
    setup: { ...completeAnswers(), followerRange: null } as ChallengeSetupEntity,
    profile: completeProfile(),
    code: "INCOMPLETE_STAGE2",
  },
  {
    name: "a setup carrying a weekly commitment outside the allowed range",
    setup: { ...completeAnswers(), weeklyCommitment: 9 } as ChallengeSetupEntity,
    profile: completeProfile(),
    code: "INCOMPLETE_STAGE2",
  },
];

for (const validationCase of validationCases) {
  test(`completion rejects ${validationCase.name} with ${validationCase.code}`, async () => {
    let matcherCalls = 0;
    const availability = new InMemoryProgrammeAvailability(["first-take"]);
    let completionWrites = 0;
    const service = buildService({
      setupRepository: {
        findOneBy: async () => validationCase.setup,
        update: async () => {
          completionWrites += 1;
        },
      },
      profileRepository: { findOneBy: async () => validationCase.profile },
      matcher: {
        match: () => {
          matcherCalls += 1;
          return firstTakeMatch;
        },
      },
      availability,
    });

    await assert.rejects(
      () => service.completeStage2(validationCase.user ?? user),
      (error: { status?: number; response?: { code?: string } }) => {
        assert.equal(error.status, 400);
        assert.equal(error.response?.code, validationCase.code);
        return true;
      },
    );

    assert.equal(matcherCalls, 0, "the matcher must not see unparsed answers");
    assert.deepEqual(
      availability.lookups,
      [],
      "content availability must not be consulted after a validation failure",
    );
    assert.equal(completionWrites, 0);
  });
}

test("a partial Stage 2 save is never completeness-checked", async () => {
  const setup = { ...completeAnswers(), followerRange: null } as ChallengeSetupEntity;
  const service = buildService({
    setupRepository: {
      upsert: async () => undefined,
      findOneBy: async () => setup,
    },
  });

  // Half-answered data is a legitimate saved state; only completeStage2
  // decides whether the questionnaire is finished.
  const status = await service.saveStage2Answers(user, { weeklyCommitment: 4 });

  assert.equal(status.setupCompleted, false);
  assert.equal(status.answers.followerRange, null);
});
