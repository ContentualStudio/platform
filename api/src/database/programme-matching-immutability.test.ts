import * as assert from "node:assert/strict";
import { test } from "node:test";
import { ProgrammeContentVersions1784950000000 } from "./migrations/1784950000000-ProgrammeContentVersions";
import { ProgrammeMatchingSnapshots1784930000000 } from "./migrations/1784930000000-ProgrammeMatchingSnapshots";
import { AssignmentAttemptsAndProgrammeVersions1784970000000 } from "./migrations/1784970000000-AssignmentAttemptsAndProgrammeVersions";

test("published matching history rejects both updates and deletes", async () => {
  const statements: string[] = [];
  const runner = {
    query: async (sql: string) => {
      statements.push(sql);
      return [];
    },
  };

  await new ProgrammeMatchingSnapshots1784930000000().up(runner as never);

  const triggerSql = statements
    .filter((statement) => statement.includes("CREATE TRIGGER"))
    .join("\n");

  assert.ok(
    /BEFORE UPDATE OR DELETE ON "programme_matching_setup_versions"/.test(
      triggerSql,
    ),
  );
  assert.ok(
    /BEFORE UPDATE OR DELETE ON "programme_matching_rules"/.test(triggerSql),
  );
  assert.ok(
    /REVOKE ALL ON "programme_matching_setup_versions" FROM PUBLIC/.test(
      statements.join("\n"),
    ),
  );
  assert.ok(
    /REVOKE ALL ON "programme_matching_rules" FROM PUBLIC/.test(
      statements.join("\n"),
    ),
  );
});

test("programme content history rejects both updates and deletes", async () => {
  const statements: string[] = [];
  const runner = {
    query: async (sql: string) => {
      statements.push(sql);
      return [];
    },
  };

  await new ProgrammeContentVersions1784950000000().up(runner as never);

  const allSql = statements.join("\n");
  assert.match(
    allSql,
    /BEFORE UPDATE OR DELETE ON "programme_content_versions"/,
  );
  assert.match(
    allSql,
    /REVOKE UPDATE, DELETE ON "programme_content_versions" FROM "content_mirror_writer"/,
  );
  assert.match(
    allSql,
    /GRANT SELECT, INSERT ON "programme_content_versions" TO "content_mirror_writer"/,
  );
  assert.doesNotMatch(
    allSql,
    /GRANT .*DELETE ON "programme_content_versions"/,
  );
});

test("assignment cutover only accepts pre-materialized complete programme graphs", async () => {
  const statements: string[] = [];
  const runner = {
    query: async (sql: string) => {
      statements.push(sql);
      return [];
    },
  };

  await new AssignmentAttemptsAndProgrammeVersions1784970000000().up(
    runner as never,
  );

  const allSql = statements.join("\n");
  assert.doesNotMatch(allSql, /INSERT INTO "programme_content_versions"/);
  assert.doesNotMatch(allSql, /FROM "programme" p/);
  assert.match(allSql, /jsonb_typeof\(v\."snapshot"->'modules'\) <> 'array'/);
  assert.match(allSql, /Cannot finish programme version cutover/);
});
