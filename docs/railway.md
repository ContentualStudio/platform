# Railway Setup

This repo is set up as an isolated monorepo. Each Railway service should use its own app directory as the service root.

## Services

| Service | Root directory | Health check |
| --- | --- | --- |
| `web` | `/web` | `/api/health` |
| `api` | `/api` | `/health` |
| `cms` | `/cms` | `/api/health` |

## Suggested Railway Commands

After creating or linking a Railway project, add three app services and set their root directories:

```bash
railway add --service web
railway add --service api
railway add --service cms

railway environment edit --service-config web source.rootDirectory "/web"
railway environment edit --service-config api source.rootDirectory "/api"
railway environment edit --service-config cms source.rootDirectory "/cms"
```

Add a dedicated Postgres database for Payload and point only the `cms` service at it. The app API should keep using its own app database.

```bash
railway add --database postgres --json
railway variable set DATABASE_URL='${{Payload Postgres.DATABASE_URL}}' --service cms
```

Set the public API URL for the frontend after the API service has a Railway domain:

```bash
railway variable set NEXT_PUBLIC_API_URL=https://your-api-service.up.railway.app --service web
```

For local development, copy the app env examples:

```bash
cp web/.env.example web/.env.local
cp api/.env.example api/.env
cp cms/.env.example cms/.env.local
```

See [docs/cms.md](cms.md) for Payload-specific local database, S3, and admin setup.

## Deploy

Deploy each service independently:

```bash
railway up ./web --path-as-root --service web --environment production --detach -m "Deploy web"
railway up ./api --path-as-root --service api --environment production --detach -m "Deploy api"
railway up ./cms --path-as-root --service cms --environment production --detach -m "Deploy cms"
```

After detached deploys, check the deployment status before treating a release as live:

```bash
railway deployment list --service web --environment production --json
railway deployment list --service api --environment production --json
railway deployment list --service cms --environment production --json
```
