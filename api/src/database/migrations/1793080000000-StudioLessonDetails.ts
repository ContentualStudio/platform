import { MigrationInterface, QueryRunner } from "typeorm";

export class StudioLessonDetails1793080000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "studio_lessons"
        ADD COLUMN "attachments" jsonb,
        ADD COLUMN "lessonOrder" integer[],
        ADD COLUMN "videoDurationSeconds" integer
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "studio_lessons"
        DROP COLUMN "attachments",
        DROP COLUMN "lessonOrder",
        DROP COLUMN "videoDurationSeconds"
    `);
  }
}
