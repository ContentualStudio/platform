# Contentual

Isolated Yarn Plug'n'Play monorepo with:

- `web`: Next.js frontend
- `api`: NestJS backend

## Local Development

```bash
yarn install
yarn dev:web
yarn dev:api
```

The web app runs on `http://localhost:3000`.
The API runs on `http://localhost:3001`.

## Build

```bash
yarn build
```

## Railway Deployment

Create one Railway project with two services:

- `web`, with root directory `/web`
- `api`, with root directory `/api`

Each app includes a `railway.toml` with its own build and start commands. See [docs/railway.md](docs/railway.md) for the exact setup commands.
