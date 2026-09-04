import "reflect-metadata";
import * as assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { DataSource } from "typeorm";
import { eventNameTokens } from "@contentual/content-engine-vocabulary";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import databaseConfig from "../config/database.config";
import appDataSource from "../database/data-source";
import { ProgrammeCompletion1784720000000 } from "../database/migrations/1784720000000-ProgrammeCompletion";
import { assertDisposableTestDatabase } from "../database/test-database-guard";
import { ContentEngineEventEntity } from "../content-engine/entities/content-engine-event.entity";
import { ContentEventDispatcher } from "../content-engine/event-dispatcher";
import { ContentEventEmitter } from "../content-engine/event-emitter";
import type { ContentEventEvaluator } from "../content-engine/event-evaluator.port";
import { ProgressionService } from "./progression.service";
import { noopProductAnalytics } from "../observability/product-analytics.port";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const skip = testDatabaseUrl ? false : "TEST_DATABASE_URL is not set";

const USER_ID = "programme-completion-event-user";
const PROGRAMME_A = "30-day-foundation";
const PROGRAMME_B = "30-day-growth";

const user: AuthenticatedUser = {
  id: USER_ID,
  email: `${USER_ID}@example.test`,
  image: null,
  name: "Completion Event",
  onboardingCompleted: true,
};

let dataSource: DataSource;

const evaluator: ContentEventEvaluator = { evaluate: async () => {} };

function buildService() {
  const emitter = new ContentEventEmitter();
  const dispatcher = new ContentEventDispatcher(
    dataSource.getRepository(ContentEngineEventEntity),
    evaluator,
    noopProductAnalytics,
  );

  return {
    service: new ProgressionService(
      dataSource,
      emitter,
      dispatcher,
      {
        completeActiveInTransaction: async () => undefined,
      } as never,
    ),
  };
}

async function assignProgramme(programmeId: string) {
  await dataSource.query(
    `UPDATE "challenge_setup"
       SET "assignedProgrammeId" = $2, "programmeStartedAt" = now(), "programmeCompletedAt" = NULL
     WHERE "userId" = $1`,
    [USER_ID, programmeId],
  );
}

before(async () => {
  if (skip) {
    return;
  }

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

  for (const table of ["content_engine_events", "programme_completion", "challenge_setup"]) {
    await dataSource.query(`DELETE FROM "${table}" WHERE "userId" = $1`, [USER_ID]);
  }
  await dataSource.query(`DELETE FROM "user" WHERE "id" = $1`, [USER_ID]);

  await dataSource.query(
    `INSERT INTO "user" ("id", "name", "email") VALUES ($1, $2, $3)`,
    [USER_ID, user.name, user.email],
  );
  await dataSource.query(
    `INSERT INTO "challenge_setup"
       ("userId", "setupCompletedAt", "assignedProgrammeId", "programmeAssignedAt", "programmeStartedAt")
     VALUES ($1, now(), $2, now(), now())`,
    [USER_ID, PROGRAMME_A],
  );
});

after(async () => {
  if (skip || !dataSource?.isInitialized) {
    return;
  }

  for (const table of ["content_engine_events", "programme_completion", "challenge_setup"]) {
    await dataSource.query(`DELETE FROM "${table}" WHERE "userId" = $1`, [USER_ID]);
  }
  await dataSource.query(`DELETE FROM "user" WHERE "id" = $1`, [USER_ID]);
  await dataSource.destroy();
});

test("the first completion writes ordinal 1 and emits both events", { skip }, async () => {
  const { service } = buildService();

  const result = await service.completeProgramme(user);
  assert.equal(result.recorded, true);

  const rows = (await dataSource.query(
    `SELECT "eventName", "payload" FROM "content_engine_events"
     WHERE "userId" = $1 ORDER BY "createdAt"`,
    [USER_ID],
  )) as { eventName: string; payload: Record<string, unknown> }[];

  assert.deepEqual(
    rows.map((row) => row.eventName),
    [eventNameTokens.programmeCompleted, eventNameTokens.programmeCountReached],
  );
  assert.deepEqual(rows[1]?.payload, { userId: USER_ID, count: 1 });

  const [setup] = (await dataSource.query(
    `SELECT "programmeCompletedAt" FROM "challenge_setup" WHERE "userId" = $1`,
    [USER_ID],
  )) as { programmeCompletedAt: Date | null }[];
  assert.ok(setup?.programmeCompletedAt);
});

test("replaying the same completion twice writes one row", { skip }, async () => {
  const { service } = buildService();

  await service.completeProgramme(user);
  const second = await service.completeProgramme(user);

  assert.equal(second.recorded, false);

  const rows = await dataSource.query(
    `SELECT COUNT(*) AS "count" FROM "programme_completion" WHERE "userId" = $1`,
    [USER_ID],
  );
  assert.equal(Number(rows[0].count), 1);
});

test("completing a second, different programme mints ordinal 2", { skip }, async () => {
  const { service } = buildService();

  await service.completeProgramme(user);
  await assignProgramme(PROGRAMME_B);
  const second = await service.completeProgramme(user);

  assert.equal(second.recorded, true);

  const rows = (await dataSource.query(
    `SELECT "eventName", "payload" FROM "content_engine_events"
     WHERE "userId" = $1 AND "eventName" = $2 ORDER BY "createdAt"`,
    [USER_ID, eventNameTokens.programmeCountReached],
  )) as { payload: Record<string, unknown> }[];

  assert.deepEqual(
    rows.map((row) => row.payload.count),
    [1, 2],
  );
});

test(
  "the migration is reversible and round-trips the completion table",
  { skip },
  async () => {
    const migration = new ProgrammeCompletion1784720000000();
    const runner = dataSource.createQueryRunner();
    await runner.connect();

    try {
      await migration.down(runner);
      assert.equal(await runner.hasTable("programme_completion"), false);
      const table = await runner.getTable("challenge_setup");
      assert.equal(
        table?.columns.some((column) => column.name === "programmeCompletedAt"),
        false,
      );

      await migration.up(runner);
      assert.equal(await runner.hasTable("programme_completion"), true);
      const restored = await runner.getTable("challenge_setup");
      assert.equal(
        restored?.columns.some((column) => column.name === "programmeCompletedAt"),
        true,
      );

      await runner.query(
        `INSERT INTO "programme_completion" ("userId", "programmeId", "completionOrdinal")
         VALUES ($1, $2, 1)`,
        [USER_ID, PROGRAMME_A],
      );

      await assert.rejects(
        () =>
          runner.query(
            `INSERT INTO "programme_completion" ("userId", "programmeId", "completionOrdinal")
             VALUES ($1, $2, 1)`,
            [USER_ID, "another-programme"],
          ),
        /UQ_programme_completion_user_ordinal/,
      );

      await runner.query(
        `DELETE FROM "programme_completion" WHERE "userId" = $1`,
        [USER_ID],
      );
    } finally {
      await runner.release();
    }
  },
);
