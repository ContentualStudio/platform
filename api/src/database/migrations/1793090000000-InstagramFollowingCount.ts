import { MigrationInterface, QueryRunner } from "typeorm";

export class InstagramFollowingCount1793090000000 implements MigrationInterface {
  name = "InstagramFollowingCount1793090000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "follower_snapshot"
        ADD COLUMN "followingCount" integer,
        ADD CONSTRAINT "CHK_follower_snapshot_following_count" CHECK ("followingCount" >= 0)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "follower_snapshot"
        DROP CONSTRAINT "CHK_follower_snapshot_following_count",
        DROP COLUMN "followingCount"
    `);
  }
}
