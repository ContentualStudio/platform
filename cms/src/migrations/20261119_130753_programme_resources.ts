import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "programmes_resources" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "title" varchar,
    "file_id" integer
  );

  CREATE TABLE "_programmes_v_version_resources" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "title" varchar,
    "file_id" integer,
    "_uuid" varchar
  );

  ALTER TABLE "programmes_resources" ADD CONSTRAINT "programmes_resources_file_id_media_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "programmes_resources" ADD CONSTRAINT "programmes_resources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."programmes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_programmes_v_version_resources" ADD CONSTRAINT "_programmes_v_version_resources_file_id_media_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_programmes_v_version_resources" ADD CONSTRAINT "_programmes_v_version_resources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_programmes_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "programmes_resources_order_idx" ON "programmes_resources" USING btree ("_order");
  CREATE INDEX "programmes_resources_parent_id_idx" ON "programmes_resources" USING btree ("_parent_id");
  CREATE INDEX "programmes_resources_file_idx" ON "programmes_resources" USING btree ("file_id");
  CREATE INDEX "_programmes_v_version_resources_order_idx" ON "_programmes_v_version_resources" USING btree ("_order");
  CREATE INDEX "_programmes_v_version_resources_parent_id_idx" ON "_programmes_v_version_resources" USING btree ("_parent_id");
  CREATE INDEX "_programmes_v_version_resources_file_idx" ON "_programmes_v_version_resources" USING btree ("file_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "programmes_resources" CASCADE;
  DROP TABLE "_programmes_v_version_resources" CASCADE;`)
}
