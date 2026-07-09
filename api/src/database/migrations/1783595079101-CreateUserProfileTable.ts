import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateUserProfileTable1783595079101
  implements MigrationInterface
{
  name = "CreateUserProfileTable1783595079101";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "user_profile" (
        "userId" text NOT NULL,
        "onboardingCompletedAt" timestamptz,
        "userType" text,
        "region" text,
        "timezone" text,
        "platforms" text array,
        "experienceLevel" text,
        "postingFrequency" text,
        "mainGoal" text,
        "biggestChallenge" text,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_profile_userId" PRIMARY KEY ("userId"),
        CONSTRAINT "FK_user_profile_userId" FOREIGN KEY ("userId")
          REFERENCES "user" ("id") ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "user_profile"`);
  }
}
