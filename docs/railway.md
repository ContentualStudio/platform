# Railway Setup

This repo is set up as an isolated monorepo. Each Railway service should use its own app directory as the service root.

## Services

| Service | Root directory | Health check |
| --- | --- | --- |
| `web` | `/web` | `/api/health` |
| `api` | `/api` | `/health` |

## Suggested Railway Commands

After creating or linking a Railway project, add two services and set their root directories:

```bash
railway add --service web
railway add --service api

railway environment edit --service-config web source.rootDirectory "/web"
railway environment edit --service-config api source.rootDirectory "/api"
```

Set the public API URL for the frontend after the API service has a Railway domain:

```bash
railway variable set NEXT_PUBLIC_API_URL=https://your-api-service.up.railway.app --service web
```

For local development, copy the app env examples:

```bash
cp web/.env.example web/.env.local
cp api/.env.example api/.env
```

## Deploy

Deploy each service independently:

```bash
railway up ./web --path-as-root --service web --environment production --detach -m "Deploy web"
railway up ./api --path-as-root --service api --environment production --detach -m "Deploy api"
```

After detached deploys, check the deployment status before treating a release as live:

```bash
railway deployment list --service web --environment production --json
railway deployment list --service api --environment production --json
```
