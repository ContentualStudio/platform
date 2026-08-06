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

A number of suites — the Content Engine firing ledger, the Content Engine event outbox, and one per event-wiring domain (Programmes & Tasks, Gamification, Progression, Instagram) — run against a real database, because their behaviour lives in the SQL (conditional `ON CONFLICT`, unique indexes, partial indexes, transactional rollback, concurrent writers, real date arithmetic) and cannot be proven with a fake repository. See [content-engine-events.md](content-engine-events.md) for what each suite covers.

The event-wiring domains added seven tables plus one column, all covered by the same guard and warning below:

| Table / column | Domain | Purpose |
| --- | --- | --- |
| `programme_task_progress` | Programmes & Tasks | Task completion/skip history; the `task.completed`/`task.skipped` emit gate |
| `programme_week_completion` | Programmes & Tasks | The `week.completed` emit gate |
| `user_streak` | Gamification | Streak state; the `streak.*` emit gate |
| `user_level` | Gamification | Level state; the `level.changed` emit gate |
| `programme_completion` | Progression | Completion history and ordinal; the `programme.completed`/`programme.count_reached` emit gate |
| `challenge_setup.programmeCompletedAt` | Progression | Read-model convenience, written after the `programme_completion` gate |
| `platform_connection` | Instagram | Connection history; the `platform.connected` emit gate |
| `follower_snapshot` | Instagram | One follower-count reading per user/platform/day |
| `follower_milestone` | Instagram | The `follower.milestone` emit gate |

```bash
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contentual_test \
  yarn workspace @contentual/api test:integration
```

Without `TEST_DATABASE_URL` these tests skip, so the default `yarn test` needs no database.

`test:integration` runs with `--test-concurrency=1`. Node's test runner otherwise runs multiple test *files* concurrently, and several suites round-trip a shared table's migration (`down()` then `up()`) to prove reversibility — run in parallel against one physical database, one file's `DROP TABLE` can hit another file's in-flight transaction. Serial file execution is what makes the suite deterministic, not a performance choice.

**`TEST_DATABASE_URL` must name a dedicated, disposable database.** The suite runs the entire migration set, which is destructive: `1784540000000-ContentMirrors` drops and recreates the mirror tables and creates database roles. Its role therefore needs migration privileges including `CREATE ROLE` — a superuser or a `CREATEROLE` role on a local or CI Postgres, never a shared environment.

`assertDisposableTestDatabase` (`api/src/database/test-database-guard.ts`) aborts the run unless both hold:

- `TEST_DATABASE_URL` and `DATABASE_URL` identify different databases. They are compared by parsed hostname, effective port, and decoded database name — credentials and query parameters are ignored, so a different username or `?sslmode=disable` will not sneak the same database past the check.
- The target database name contains `test`.

Create one locally with `createdb contentual_test`.
