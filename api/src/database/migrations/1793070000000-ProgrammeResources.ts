import type { MigrationInterface, QueryRunner } from "typeorm";

/** Programme-level downloads mirrored from the CMS as [{ title, url }]. */
export class ProgrammeResources1793070000000 implements MigrationInterface {
  name = "ProgrammeResources1793070000000";
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(
      `ALTER TABLE "programme" ADD COLUMN "resources" jsonb NOT NULL DEFAULT '[]'`,
    );
  }
  async down(runner: QueryRunner): Promise<void> {
    await runner.query('ALTER TABLE "programme" DROP COLUMN "resources"');
  }
}
