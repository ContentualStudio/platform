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
- `lessons`: draftable lesson content with optional PDF template media.
- `programmes`: draftable programme content linked to lessons.
- `tasks`: draftable task content linked to lessons.
- `engine-rules`: draftable JSON rules for the content engine.

`lessons`, `programmes`, `tasks`, and `engine-rules` all use Payload drafts. Only published documents should be considered eligible for the future publish sync.

## Migrations

Payload manages its own schema. Migrations live in `cms/src/migrations` and are committed to the repo. After changing a collection, generate and apply a migration:

```bash
yarn workspace @contentual/cms migrate:create <name>
yarn workspace @contentual/cms migrate
```

Deploys apply migrations automatically: the `cms` Railway service start command runs `npm run migrate && npm run start`.

Do not add Payload tables to `api/src/database/migrations`, and do not point the API at the Payload `DATABASE_URL`.

`cms/tsconfig.json` excludes `src/migrations` from type-checking. This is deliberate. `drizzle-orm` declares 28 peer dependencies, so package managers install a separate copy for `@payloadcms/db-postgres` and for `@payloadcms/drizzle`. Their `SQL` class has a `private` field, which makes TypeScript treat the two copies as incompatible types — so the generated migration's `db.execute(sql\`...\`)` fails to type-check even though it runs correctly. Migrations are generated code, are executed by Payload's own loader rather than `tsc`, and are excluded from ESLint for the same reason.

Version pinning does **not** fix this: both copies are already the same version, so `resolutions` (Yarn), `overrides` (npm) and `yarn dedupe` are all no-ops. A `paths` mapping in `tsconfig.json` is also not a fix — it silently works on a local Yarn install, where one copy is hoisted to the repo root, and silently fails on Railway, which builds `cms` standalone with npm and nests both copies.

## Media URLs

Media is uploaded straight to S3 (`disableLocalStorage`) and served from `AWS_S3_CDN_BASE_URL`, not proxied through Payload. A file stored under the `payload/media` prefix resolves to `<AWS_S3_CDN_BASE_URL>/payload/media/<filename>`. `AWS_S3_CDN_BASE_URL` must point at the CDN provisioned in the S3/CDN ticket.

## Environment Validation

`cms/src/payload.config.ts` requires its environment variables at boot and will refuse to start if any are missing. Two cases relax this deliberately:

- `next build` sets `NEXT_PHASE=phase-production-build`, and Next evaluates the config to collect page data before runtime secrets exist.
- Schema-only commands (`migrate`, `migrate:create`, `generate:types`, `generate:importmap`) set `PAYLOAD_SCHEMA_COMMAND=true`; they need `DATABASE_URL` but never touch S3.

`DATABASE_URL` stays strict for schema commands, since migrations cannot run without it.
