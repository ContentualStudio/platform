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
