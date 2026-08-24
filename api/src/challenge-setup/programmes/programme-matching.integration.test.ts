import "reflect-metadata";
import * as assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { DataSource } from "typeorm";
import type { AuthenticatedUser } from "../../auth/guards/session.guard";
import databaseConfig from "../../config/database.config";
// Imported for its module side effect: it populates process.env from
// .env.local / .env, so databaseConfig() below reports the developer's real
// DATABASE_URL rather than the built-in fallback.
import appDataSource from "../../database/data-source";
import { assertDisposableTestDatabase } from "../../database/test-database-guard";
import { ChallengeSetupService } from "../challenge-setup.service";
import { ProgrammeContentRepository } from "./programme-content.repository";
import { ProgrammeMatcher } from "./programme-matcher";

// What the unit suite structurally cannot prove: that the pessimistic row lock
// is real, that a failed content lookup rolls the whole completion back, that
// the audit columns the migration added actually accept the values the service
// writes, and that the published-slug lookup reads the real mirror table.
//
//   TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_api_test \
//   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual \
//     yarn workspace @contentual/api test:integration
//
// See docs/database.md. Without the variable the whole file skips, so the
// default unit-test run stays green on a machine with no database.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const skip = testDatabaseUrl ? false : "TEST_DATABASE_URL is not set";

const USER_ID = "programme-matching-user";
const SLUG = "first-take";
const MIRROR_DOCUMENT_ID = "programme-matching-first-take";

const user: AuthenticatedUser = {
  id: USER_ID,
  email: `${USER_ID}@example.test`,
  image: null,
  name: "Matching Creator",
  onboardingCompleted: true,
};

let dataSource: DataSource;

function buildService() {
  return new ChallengeSetupService(
    dataSource.getRepository("ChallengeSetupEntity") as never,
    dataSource.getRepository("UserProfileEntity") as never,
    new ProgrammeMatcher(),
    dataSource,
    { emit: async () => ({ id: "unused" }) } as never,
    { dispatch: async () => ({ eventId: "unused", delivered: true }) } as never,
    new ProgrammeContentRepository(dataSource),
  );
}

async function setupRow(): Promise<Record<string, unknown> | undefined> {
  const [row] = (await dataSource.query(
    `SELECT "setupCompletedAt", "assignedProgrammeId", "programmeAssignedAt",
            "matchAlgorithmVersion", "matchLeafId", "weeklyCommitment"
     FROM "challenge_setup" WHERE "userId" = $1`,
    [USER_ID],
  )) as Record<string, unknown>[];

  return row;
}

async function publishProgramme(): Promise<void> {
  await dataSource.query(
    `INSERT INTO "programme"
       ("sourceDocumentId", "sourceUpdatedAt", "publishedAt", "slug", "title")
     VALUES ($1, now(), now(), $2, $3)
     ON CONFLICT ("sourceDocumentId") DO NOTHING`,
    [MIRROR_DOCUMENT_ID, SLUG, "First Take"],
  );
}

async function unpublishProgramme(): Promise<void> {
  await dataSource.query(`DELETE FROM "programme" WHERE "slug" = $1`, [SLUG]);
}

before(async () => {
  if (skip) {
    return;
  }

  // Refuses to touch anything that is not a separate, disposable database.
  assertDisposableTestDatabase(testDatabaseUrl, databaseConfig().database.url);

  dataSource = new DataSource({
    ...appDataSource.options,
    url: testDatabaseUrl,
  } as typeof appDataSource.options);

  await dataSource.initialize();
  await dataSource.runMigrations();
});

beforeEach(async () => {
  if (skip) {
    return;
  }

  await unpublishProgramme();
  await dataSource.query(`DELETE FROM "challenge_setup" WHERE "userId" = $1`, [
    USER_ID,
  ]);
  await dataSource.query(`DELETE FROM "user_profile" WHERE "userId" = $1`, [
    USER_ID,
  ]);
  await dataSource.query(
    `INSERT INTO "user" ("id", "name", "email") VALUES ($1, $2, $3)
     ON CONFLICT ("id") DO NOTHING`,
    [USER_ID, user.name, user.email],
  );
  await dataSource.query(
    `INSERT INTO "user_profile"
       ("userId", "userType", "region", "timezone", "platforms",
        "experienceLevel", "postingFrequency", "mainGoal", "biggestChallenge")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      USER_ID,
      "Independent Creator",
      "Nigeria",
      "Africa/Lagos",
      ["Instagram"],
      "Intermediate (6–18 months)",
      "A few times a week",
      "Grow my audience",
      "Staying consistent",
    ],
  );
  await dataSource.query(
    `INSERT INTO "challenge_setup"
       ("userId", "platforms", "postingGoal", "weeklyCommitment", "availableDays",
        "sawTestimonial", "nicheDefined", "contentType", "followerRange",
        "instagramConnected", "milestone")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      USER_ID,
      ["Instagram"],
      "Daily",
      5,
      ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      true,
      "Yes",
      "Educational",
      "1,001–5,000",
      false,
      "Publish consistently",
    ],
  );
});

after(async () => {
  if (skip || !dataSource?.isInitialized) {
    return;
  }

  await unpublishProgramme();
  await dataSource.query(`DELETE FROM "challenge_setup" WHERE "userId" = $1`, [
    USER_ID,
  ]);
  await dataSource.query(`DELETE FROM "user_profile" WHERE "userId" = $1`, [
    USER_ID,
  ]);
  await dataSource.query(`DELETE FROM "user" WHERE "id" = $1`, [USER_ID]);
  await dataSource.destroy();
});

test(
  "completion stores the matched slug and its audit trail",
  { skip },
  async () => {
    await publishProgramme();

    const status = await buildService().completeStage2(user);

    const row = await setupRow();
    assert.equal(row?.assignedProgrammeId, SLUG);
    assert.equal(row?.matchAlgorithmVersion, "phase-1-v1");
    assert.equal(row?.matchLeafId, "first-take-catch-all");
    assert.ok(row?.setupCompletedAt);
    assert.ok(row?.programmeAssignedAt);
    assert.equal(status.setupCompleted, true);
  },
);

test(
  "an unpublished programme rolls the whole completion back",
  { skip },
  async () => {
    // No mirror row exists for the matched slug.
    await assert.rejects(
      () => buildService().completeStage2(user),
      (error: { status?: number; response?: { code?: string } }) => {
        assert.equal(error.status, 500);
        assert.equal(error.response?.code, "PROGRAMME_CONTENT_UNAVAILABLE");
        return true;
      },
    );

    const row = await setupRow();
    assert.equal(row?.setupCompletedAt, null);
    assert.equal(row?.assignedProgrammeId, null);
    assert.equal(row?.programmeAssignedAt, null);
    assert.equal(row?.matchAlgorithmVersion, null);
    assert.equal(row?.matchLeafId, null);
    assert.equal(row?.weeklyCommitment, 5, "the answers survive the rollback");
  },
);

test(
  "resubmitting leaves the original assignment and timestamps untouched",
  { skip },
  async () => {
    await publishProgramme();
    const service = buildService();

    await service.completeStage2(user);
    const first = await setupRow();

    await service.completeStage2(user);
    const second = await setupRow();

    assert.deepEqual(second, first, "a repeat submission changes nothing");
  },
);

test(
  "concurrent completions on separate connections commit one assignment",
  { skip },
  async () => {
    await publishProgramme();

    // Two services, so the two transactions genuinely contend for the row lock
    // on separate pooled connections rather than queueing in one client.
    const [first, second] = await Promise.all([
      buildService().completeStage2(user),
      buildService().completeStage2(user),
    ]);

    const [{ count }] = (await dataSource.query(
      `SELECT count(*)::int AS count FROM "challenge_setup"
       WHERE "userId" = $1 AND "setupCompletedAt" IS NOT NULL`,
      [USER_ID],
    )) as { count: number }[];

    assert.equal(count, 1);
    assert.equal(
      first.programmeAssignedAt,
      second.programmeAssignedAt,
      "both callers observe the same committed assignment",
    );

    const row = await setupRow();
    assert.equal(row?.matchAlgorithmVersion, "phase-1-v1");
    assert.equal(row?.matchLeafId, "first-take-catch-all");
  },
);

test(
  "a partial save racing completion cannot rewrite the matched answers",
  { skip },
  async () => {
    await publishProgramme();

    const [completion, save] = await Promise.allSettled([
      buildService().completeStage2(user),
      buildService().saveStage2Answers(user, { weeklyCommitment: 1 }),
    ]);

    assert.equal(completion.status, "fulfilled");

    const row = await setupRow();
    assert.equal(row?.assignedProgrammeId, SLUG);

    if (save.status === "rejected") {
      assert.equal(save.reason.response?.code, "SETUP_ALREADY_COMPLETED");
      assert.equal(row?.weeklyCommitment, 5);
    } else {
      // The save committed first, so the assignment was matched from the value
      // that is stored — the two never disagree.
      assert.equal(row?.weeklyCommitment, 1);
    }
  },
);

test(
  "the published mirror lookup finds the real seeded row",
  { skip },
  async () => {
    await publishProgramme();
    const content = new ProgrammeContentRepository(dataSource);

    const programme = await content.findProgramme(SLUG);
    assert.equal(programme?.id, SLUG);
    assert.equal(programme?.title, "First Take");
    assert.equal(await content.findProgramme("not-a-programme"), undefined);
  },
);

test("beginProgramme still starts the assigned programme", { skip }, async () => {
  await publishProgramme();
  const service = buildService();
  await service.completeStage2(user);

  const status = await service.beginProgramme(user);

  const [row] = (await dataSource.query(
    `SELECT "programmeStartedAt", "day1ScheduledFor" FROM "challenge_setup"
     WHERE "userId" = $1`,
    [USER_ID],
  )) as { programmeStartedAt: Date | null; day1ScheduledFor: Date | null }[];

  // Matching assigns; starting stays a separate, later decision.
  assert.ok(row.programmeStartedAt, "the start is recorded");
  assert.ok(row.day1ScheduledFor, "Day 1 is scheduled");
  assert.equal(status.programmeStarted, true);
});
