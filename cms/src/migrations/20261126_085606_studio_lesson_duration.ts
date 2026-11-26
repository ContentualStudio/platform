import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "lessons" ADD COLUMN "video_duration_seconds" numeric;
  ALTER TABLE "_lessons_v" ADD COLUMN "version_video_duration_seconds" numeric;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "lessons" DROP COLUMN "video_duration_seconds";
  ALTER TABLE "_lessons_v" DROP COLUMN "version_video_duration_seconds";`)
}
