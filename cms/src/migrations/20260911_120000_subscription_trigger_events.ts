import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Three billing events join the Content Engine vocabulary
// (@contentual/content-engine-vocabulary `eventNames`), so the rule
// authoring select gains three options. Payload stores that select as a
// Postgres enum on both the live and the version table; a value cannot be
// removed from an enum in place, so `down` rewrites the type.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_engine_rules_trigger_event" ADD VALUE IF NOT EXISTS 'subscription.started';
  ALTER TYPE "public"."enum_engine_rules_trigger_event" ADD VALUE IF NOT EXISTS 'subscription.changed';
  ALTER TYPE "public"."enum_engine_rules_trigger_event" ADD VALUE IF NOT EXISTS 'subscription.ended';
  ALTER TYPE "public"."enum__engine_rules_v_version_trigger_event" ADD VALUE IF NOT EXISTS 'subscription.started';
  ALTER TYPE "public"."enum__engine_rules_v_version_trigger_event" ADD VALUE IF NOT EXISTS 'subscription.changed';
  ALTER TYPE "public"."enum__engine_rules_v_version_trigger_event" ADD VALUE IF NOT EXISTS 'subscription.ended';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "engine_rules" WHERE "trigger_event"::text IN ('subscription.started', 'subscription.changed', 'subscription.ended');
  DELETE FROM "_engine_rules_v" WHERE "version_trigger_event"::text IN ('subscription.started', 'subscription.changed', 'subscription.ended');
  ALTER TABLE "engine_rules" ALTER COLUMN "trigger_event" TYPE text;
  ALTER TABLE "_engine_rules_v" ALTER COLUMN "version_trigger_event" TYPE text;
  DROP TYPE "public"."enum_engine_rules_trigger_event";
  DROP TYPE "public"."enum__engine_rules_v_version_trigger_event";
  CREATE TYPE "public"."enum_engine_rules_trigger_event" AS ENUM('task.completed', 'task.skipped', 'programme.started', 'programme.completed', 'programme.count_reached', 'streak.reached', 'streak.broken', 'streak.resumed', 'week.completed', 'level.changed', 'platform.connected', 'follower.milestone');
  CREATE TYPE "public"."enum__engine_rules_v_version_trigger_event" AS ENUM('task.completed', 'task.skipped', 'programme.started', 'programme.completed', 'programme.count_reached', 'streak.reached', 'streak.broken', 'streak.resumed', 'week.completed', 'level.changed', 'platform.connected', 'follower.milestone');
  ALTER TABLE "engine_rules" ALTER COLUMN "trigger_event" TYPE "public"."enum_engine_rules_trigger_event" USING "trigger_event"::"public"."enum_engine_rules_trigger_event";
  ALTER TABLE "_engine_rules_v" ALTER COLUMN "version_trigger_event" TYPE "public"."enum__engine_rules_v_version_trigger_event" USING "version_trigger_event"::"public"."enum__engine_rules_v_version_trigger_event";`)
}
