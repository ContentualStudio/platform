# Payload CMS Setup

Payload runs as a standalone service in `cms`. It has its own Postgres database, owns its own schema, and is not connected to the app database. App-facing projection from Payload should go through the later one-way publish sync, not through direct reads from the Payload database.

## Local Development

Create a dedicated local database for Payload:

```bash
createdb contentual_payload
```

Copy the CMS environment example:

```bash
cp cms/.env.example cms/.env.local
```

Set these values in `cms/.env.local`:

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_payload
PAYLOAD_SECRET=replace-with-a-long-random-secret
PAYLOAD_PUBLIC_SERVER_URL=http://localhost:3002
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET_NAME=
AWS_S3_CDN_BASE_URL=https://cdn.example.com
```

Apply the Payload schema to the fresh database:

```bash
yarn workspace @contentual/cms migrate
```

Start Payload:

```bash
yarn dev:cms
```

Open `http://localhost:3002/admin`. The first Payload-managed admin user is created through the Payload admin screen. These accounts are independent from Contentual app users.

## Content Model

The initial CMS exposes:

- `users`: Payload admin users.
- `media`: upload collection stored in S3 under `payload/media`.
- `lessons`: draftable lesson content with an ordered list of media attachments.
- `programmes`: draftable First Take programme content with duration, level,
  difficulty, track, welcome copy, milestones, and insight moments. Modules are
  derived from the Module collection; the legacy lesson relationship remains
  readable during rollout.
- `modules`: versioned, draftable programme modules with authored order and
  ordered lesson relationships.
- `tasks`: draftable scheduled task content linked to a programme and module,
  with content type, day/order, day type, time estimate, publish-slot metadata,
  and pause/output copy. The legacy lesson relationship remains readable during
  rollout.
- `engine-rules`: draftable content engine rules, authored from the closed vocabulary.
- `engine-badges`: the catalogue of badges an `award_badge` rule may target.
- `engine-call-types`: the catalogue of call types a `prompt_call` rule may target.

`lessons`, `programmes`, `modules`, `tasks`, `engine-rules`, `engine-badges`, and
`engine-call-types` all use Payload drafts. Only published documents are eligible
for the mirror.

### First Take authoring rules

Programme tracks are `starter`, `grinder`, `pro`, `recovery`, `smb`, and
`keep_creating`. Experience levels are `beginner`, `intermediate`, and
`advanced`; difficulties are `easy`, `medium`, and `hard`. Task day types are
`push`, `protect`, and `recharge`.

Programme duration and milestone trigger days are positive integers.
Published tasks require a positive day number within the programme duration,
positive order within the day, a positive time estimate, and a module belonging
to the same published programme. Published tasks also require one of the
authored content types `video`, `photo`, `caption`, or `story`; a task without a
content type is unavailable at runtime rather than being coerced to a generic
value. The programme/day/order combination is unique. A publish slot must have
a positive post number; a non-publish task must leave post number empty. Module
order is unique within its programme. Insight Moment triggers are `day`,
`task_completed`, `week_completed`, or `three_consecutive_skipped_days`. Drafts
remain editable while these publication checks are incomplete.

### Authoring an engine rule

A rule is `name` + immutable `key` + `description`, plus:

- **Trigger event** — one of the twelve v1 events. It also decides which fields the rule's conditions can read.
- **Conditions** — a flat list combined with AND. Each row picks a field (the trigger event's payload fields, or one of the six allowlisted user attributes), an operator permitted for that field's type, and a typed value. Ordering operators (`gte`, `lte`) are offered for number fields only; `in` takes a list of typed entries. Nested groups and OR are not part of v1.
- **Effect** — one of `suggest_programme`, `unlock_programme`, `award_badge`, `prompt_call`, `in-app-message`, with exactly the parameter that effect needs. Programme, badge, and call-type targets are relationships; their dropdowns show only published, active documents. `grant_call` exists in the vocabulary but cannot be authored in v1 and is rejected on publish with `grant_call is not available in v1`.
- **Dedupe scope** — how often the rule may fire for the same user.
- **Active** — off by default.

Every token in those dropdowns comes from `@contentual/content-engine-vocabulary`; the CMS never restates one. The admin UI narrows the choices, but the server is the trust boundary: a `beforeValidate` hook merges the incoming update with the stored document and validates the whole rule whenever the result would be published. Incomplete drafts stay saveable — they simply cannot be published, and so cannot reach the mirror.

**Published is not the same as active.** Publishing makes a rule real and mirrors it; activating makes it fire. A published rule is mirrored either way, with `active` reflecting the checkbox, so an operator can stage a rule and switch it on later, and can switch one off without deleting it. The evaluator filters `active = true` when it reads. Only draft, unpublished, and deleted rules are absent from the mirror.

### Badge and call-type catalogues

Both catalogues hold `name`, an immutable unique `key`, `description`, and `active`. Create the entry a rule needs before authoring the rule that targets it — the relationship dropdown only lists published, active documents. Deactivating an entry keeps its mirror row with `active = false` rather than removing it, so runtime consumers can tell a deactivated definition from an unknown one.

The catalogues intentionally ship empty: their contents are a product decision, not a schema one.

### First Take v1.1 seed

The approved First Take v1.1 source is normalized in
`cms/src/seed/first-take-v1.1.ts`. The seed upserts one `first-take`
Programme, six Modules, 13 Lessons, 22 ordered Tasks across 21 days, nine
milestones, and four Insight Moments. Day 21 is intentionally represented as
two Tasks so Posts 9 and 10 retain separate `orderWithinDay` and `postNumber`
values. The source schedule contains ten publish slots.

Run it against the CMS database after applying migrations:

```bash
yarn workspace @contentual/cms seed:first-take
```

The seven approved workbook resources are represented as stable resource
specifications and are attached to Lessons only when their existing Payload
Media ids are supplied. Pass them as a JSON object keyed by resource slug:

```bash
FIRST_TAKE_RESOURCE_MEDIA_IDS='{"hook-formula-cheatsheet":123}' \
  yarn workspace @contentual/cms seed:first-take
```

The alternative operational path is to upload the seven files manually in
Payload, attach them to the authored Lessons in the required order, publish
those Lessons, and then run the mirror backfill. The seed reports missing
resource ids rather than creating fake PDFs; the JSON option is only for
automating those Payload relationships. Content and product sign-off remains
blocked until all seven files are attached. After publishing, reconcile the
application mirror in dependency order:

```bash
yarn workspace @contentual/cms backfill:first-take
```

That command requires `APP_MIRROR_DATABASE_URL` and backfills `programmes`,
`lessons`, `modules`, and `tasks` from published Payload records.

## App Content Mirror

Payload projects published content into read-only tables in the app database. Each synced collection maps to one mirror table with typed columns:

| Payload collection | Mirror table | Content columns |
| --- | --- | --- |
| `lessons` | `studio_lessons` | `slug`, `title`, `summary`, `body`, ordered `attachmentsIds` |
| `programmes` | `programme` | `slug`, `title`, `description`, duration/enums, welcome copy, `milestones`, `insightMoments`, legacy `lessonIds` |
| `modules` | `programme_modules` | `slug`, `title`, `moduleOrder`, `programmeId`, ordered `lessonIds` |
| `tasks` | `programme_tasks` | `slug`, `title`, `instructions`, content type, programme/module ids, day/order/type/time, publish metadata, pause/output copy, legacy `lessonId` |
| `engine-rules` | `engine_rules` | `key`, `name`, `description`, `triggerEvent`, `conditions`, `effectType`, `effectParams`, `dedupeScope`, `active` |
| `engine-badges` | `engine_badges` | `key`, `name`, `description`, `active` |
| `engine-call-types` | `engine_call_types` | `key`, `name`, `description`, `active` |

Every mirror also carries the projection envelope: `sourceDocumentId` (the primary key, the Payload document id), `sourceUpdatedAt`, `publishedAt`, and `mirroredAt`. Relationship ids are stored as `text` so the column type does not change with the shape Payload returns.

`engine_rules` stores evaluator-shaped data, not Payload's form layout: `conditions` is the normalized `{ source, field, operator, value }` list and `effectParams` is exactly one of `{ programmeSourceId }`, `{ badgeSourceId }`, `{ callTypeSourceId }`, or `{ message }`, with relationships normalized to source-document ids. The projection runs the same validator that gates publication, so the CMS and the mirror cannot disagree about what a rule means. `(triggerEvent, active)` is indexed for the evaluator's hot path. There are no foreign keys between mirror tables — they synchronize independently, and effect handlers validate their target at execution time.

Columns are typed rather than a single `jsonb` blob so downstream features can index, join, and constrain against mirror rows. Adding a synced collection means adding an entry to `cms/src/content-sync/mappings.ts` and a mirror table to the app migration — the hook, queue, retry, audit, and backfill machinery is collection-agnostic.

Each synced collection has an `afterChange` / `afterDelete` hook that queues a durable Payload job. The job re-reads the latest document, upserts a published projection or removes an unpublished projection, and retries transient failures three times. Jobs are drained by an autorun cron every minute, so a publish reaches the mirror within about a minute rather than instantly. Successful and failed operations are visible in Payload jobs and are recorded in the app-side sync-event table when the app database is reachable.

### Database roles

The mirror migration creates two `NOLOGIN` group roles and revokes mirror privileges from `PUBLIC`:

- `content_mirror_writer` — `SELECT`/`INSERT`/`UPDATE`/`DELETE` on the mirror tables and `content_mirror_sync_events`. Granted to the CMS login role.
- `content_mirror_reader` — `SELECT` only. Granted to the API login role.

Grant them to the deployed login roles:

```sql
GRANT content_mirror_writer TO cms_app_user;
GRANT content_mirror_reader TO api_app_user;
```

`APP_MIRROR_DATABASE_URL` must use the CMS role, not the API's general app credential. This is what keeps the mirrors read-only to the application: no Server Action or Route Handler can write to them because the API's role holds no write grant.

One caveat: a table's owner bypasses grants. If migrations run as the same role the API connects with, that role owns the mirror tables and can still write to them regardless of the revoke. In deployed environments run migrations as a separate owner role so the restriction is actually enforced. Locally both are `postgres`, so the grants are documentation rather than enforcement.

To reconcile drift, `POST /api/content-mirror/backfill/:collection` as a logged-in Payload admin, where `collection` is one of `lessons`, `programmes`, `modules`, `tasks`, `engine-rules`, `engine-badges`, or `engine-call-types`.

For a full First Take resync, backfill `programmes`, then `lessons`, then `modules`, then `tasks`. For a full engine resync, run the backfills in dependency order so a rule never lands before the target it names: `programmes`, then `engine-badges`, then `engine-call-types`, then `engine-rules`.

```bash
for collection in programmes engine-badges engine-call-types engine-rules; do
  curl -X POST "$CMS_URL/api/content-mirror/backfill/$collection" \
    -H "Cookie: payload-token=$PAYLOAD_TOKEN"
done
```

A projection that fails — say a published rule that no longer validates — is recorded and rethrown, so it is visible both in the Payload admin's jobs view (failed `mirror-document` / `backfill-content-mirror` jobs, retained because `deleteJobOnComplete` is false) and in the app-side `content_mirror_sync_events` table, which holds the collection, document id, operation, status, and error for each attempt. This queues the `backfill-content-mirror` task. A backfill stages the published projection into a transaction-scoped temp table and applies inserts, updates, and deletions in one app-Postgres transaction, so readers continue seeing the existing mirror until it commits.

### Tests

Unit tests over the projections and hooks run with `yarn workspace @contentual/cms test`. The integration tests in `app-mirror.integration.test.ts` exercise the generated SQL and are skipped unless pointed at a database with the mirror migration applied:

```bash
APP_MIRROR_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_app_test \
  yarn workspace @contentual/cms test
```

They truncate the mirror tables, so use a dedicated disposable database whose
name contains `test`; never point them at development, staging, or production.

## Migrations

Payload manages its own schema. Migrations live in `cms/src/migrations` and are committed to the repo. After changing a collection, generate and apply a migration:

```bash
yarn workspace @contentual/cms migrate:create <name>
yarn workspace @contentual/cms migrate
```

Deploys apply migrations automatically. `cms/railway.toml` sets `preDeployCommand = ["yarn workspace @contentual/cms migrate"]`, which Railway runs once between build and deploy, with the service's environment variables available. If a migration fails the command exits non-zero and the deploy is halted, so a bad migration never reaches a running container.

This belongs in the pre-deploy step rather than the start command: the start command runs on every container start, including restarts and replica scale-ups, which would let concurrent migrations race each other.

To run a migration by hand against a Railway database:

```bash
railway run --service cms yarn workspace @contentual/cms migrate
```

One known gap: if `DATABASE_URL` points at a reachable Postgres server but a database that does not exist, `payload migrate` exits 0 without doing anything. An unreachable host and a failing migration both correctly exit non-zero. Railway provisions the database with the service, so this mainly matters if someone points `DATABASE_URL` at the wrong database by hand.

Do not add Payload tables to `api/src/database/migrations`, and do not point the API at the Payload `DATABASE_URL`.

Write migrations with `migrate:create`, not by hand. Payload derives relationship column names from the *target* collection, not the field name: a `relationship` field named `attachments` pointing at `media` becomes `lessons_rels.media_id` with `path = 'attachments'`. A hand-written migration that guesses `attachments_id` produces a schema Payload will never query. Hand-edit the generated file only to add data backfills, and keep the `.json` snapshot the command emits alongside it — `migrate:create` diffs against the newest snapshot, so a missing one makes the next migration re-emit changes that are already applied.

Payload treats *every* `.ts`/`.js` file in `cms/src/migrations` except `index.ts` as a migration. Tests live in `cms/src/migrations/__tests__/`; the subdirectory is skipped because the filter only matches file extensions.

Dev mode pushes schema changes straight to the database and records a sentinel `dev` row in `payload_migrations` with `batch = -1`. On a database in that state `payload migrate` will not reconcile anything — it skips the sentinel and replays every migration from the first one against the already-pushed schema, which fails on the first `CREATE TABLE`. Use `payload migrate:fresh` to drop the local database and replay cleanly. Production never enters this state: Payload disables push when `NODE_ENV=production`.

`cms/tsconfig.json` excludes `src/migrations` from type-checking. This is deliberate. `drizzle-orm` declares 28 peer dependencies, so package managers install a separate copy for `@payloadcms/db-postgres` and for `@payloadcms/drizzle`. Their `SQL` class has a `private` field, which makes TypeScript treat the two copies as incompatible types — so the generated migration's `db.execute(sql\`...\`)`fails to type-check even though it runs correctly. Migrations are generated code, are executed by Payload's own loader rather than`tsc`, and are excluded from ESLint for the same reason.

Version pinning does **not** fix this: both copies are already the same version, so `resolutions` (Yarn), `overrides` (npm) and `yarn dedupe` are all no-ops. A `paths` mapping in `tsconfig.json` is also not a fix — it silently works on a local Yarn install, where one copy is hoisted to the repo root, and silently fails on Railway, which builds `cms` standalone with npm and nests both copies.

## Media URLs

Media is uploaded straight to S3 (`disableLocalStorage`) and served from `AWS_S3_CDN_BASE_URL`, not proxied through Payload. A file stored under the `payload/media` prefix resolves to `<AWS_S3_CDN_BASE_URL>/payload/media/<filename>`. `AWS_S3_CDN_BASE_URL` must point at the CDN provisioned in the S3/CDN ticket.

## Environment Validation

`cms/src/payload.config.ts` requires its environment variables at boot and will refuse to start if any are missing. Two cases relax this deliberately:

- `next build` sets `NEXT_PHASE=phase-production-build`, and Next evaluates the config to collect page data before runtime secrets exist.
- Schema-only commands (`migrate`, `migrate:create`, `generate:types`, `generate:importmap`) set `PAYLOAD_SCHEMA_COMMAND=true`; they need `DATABASE_URL` but never touch S3.

`DATABASE_URL` stays strict for schema commands, since migrations cannot run without it.
