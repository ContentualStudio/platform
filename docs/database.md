# Database

The API uses PostgreSQL through Nest's TypeORM integration.

## Environment

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual
DATABASE_SSL=false
TYPEORM_SYNCHRONIZE=false
TYPEORM_LOGGING=false
```

Keep `TYPEORM_SYNCHRONIZE=false` by default. It can mutate schema at runtime and should not be enabled in production. Domain modules should register entities with `TypeOrmModule.forFeature([...])`; the root database connection has `autoLoadEntities` enabled so those entities are picked up without leaking domain imports into `AppModule`.

## Integration tests

A few suites — currently the Content Engine firing ledger and the Content Engine event outbox — run against a real database, because their behaviour lives in the SQL (conditional `ON CONFLICT`, unique indexes, transactional rollback, concurrent writers) and cannot be proven with a fake repository. See [content-engine-events.md](content-engine-events.md) for what the outbox suite covers.

```bash
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_test \
  yarn workspace @contentual/api test:integration
```

Without `TEST_DATABASE_URL` these tests skip, so the default `yarn test` needs no database.

**`TEST_DATABASE_URL` must name a dedicated, disposable database.** The suite runs the entire migration set, which is destructive: `1784540000000-ContentMirrors` drops and recreates the mirror tables and creates database roles. Its role therefore needs migration privileges including `CREATE ROLE` — a superuser or a `CREATEROLE` role on a local or CI Postgres, never a shared environment.

`assertDisposableTestDatabase` (`api/src/database/test-database-guard.ts`) aborts the run unless both hold:

- `TEST_DATABASE_URL` and `DATABASE_URL` identify different databases. They are compared by parsed hostname, effective port, and decoded database name — credentials and query parameters are ignored, so a different username or `?sslmode=disable` will not sneak the same database past the check.
- The target database name contains `test`.

Create one locally with `createdb contentual_test`.
