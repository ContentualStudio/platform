# Contentual

Isolated Yarn workspaces monorepo with:

- `web`: Next.js frontend
- `api`: NestJS backend
- `cms`: Payload CMS for content authoring

> **Note:** this repo uses the `node-modules` linker rather than Yarn Plug'n'Play. Payload requires exactly one copy of `payload`, `@payloadcms/*` and `react` in the dependency graph; PnP creates a separate virtual instance per peer-dependency resolution, which gives the admin panel multiple React contexts and breaks it at runtime. Do not switch `nodeLinker` back to `pnp`.

## Local Development

```bash
yarn install
yarn dev:web
yarn dev:api
yarn dev:cms
```

The web app runs on `http://localhost:3000`.
The API runs on `http://localhost:3001`.
The CMS admin runs on `http://localhost:3002/admin`.

The CMS needs its own database and env before `yarn dev:cms` will start — see [docs/cms.md](docs/cms.md) for the setup steps. It owns its own Postgres schema, separate from the app database.

## Build

```bash
yarn build
```

## Railway Deployment

Create one Railway project with three app services:

- `web`, with root directory `/web`
- `api`, with root directory `/api`
- `cms`, with root directory `/cms`

Plus two Postgres databases: one for the app (`api`) and a separate one for Payload (`cms`). The two schemas are managed independently and neither migrates the other's tables.

Each app includes a `railway.toml` with its own build and start commands. See [docs/railway.md](docs/railway.md) for the exact setup commands, and [docs/cms.md](docs/cms.md) for the CMS-specific environment variables.
