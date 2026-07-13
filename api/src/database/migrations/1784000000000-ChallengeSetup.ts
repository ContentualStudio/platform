import { MigrationInterface, QueryRunner } from "typeorm";

export class ChallengeSetup1784000000000 implements MigrationInterface {
  name = "ChallengeSetup1784000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "challenge_setup" ("userId" text NOT NULL, "platforms" text array, "postingGoal" text, "weeklyCommitment" integer, "nicheDefined" text, "contentType" text, "followerRange" text, "instagramConnected" boolean NOT NULL DEFAULT false, "milestone" text, "setupCompletedAt" TIMESTAMP WITH TIME ZONE, "assignedProgrammeId" text, "programmeStartedAt" TIMESTAMP WITH TIME ZONE, "day1ScheduledFor" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_challenge_setup_userId" PRIMARY KEY ("userId"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "challenge_setup" ADD CONSTRAINT "FK_challenge_setup_userId" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "challenge_setup" DROP CONSTRAINT "FK_challenge_setup_userId"`,
    );
    await queryRunner.query(`DROP TABLE "challenge_setup"`);
  }
}
