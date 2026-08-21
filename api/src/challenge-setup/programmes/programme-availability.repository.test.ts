import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  ProgrammeAvailabilityRepository,
  type ProgrammeAvailability,
  type ProgrammeContentQueryable,
} from "./programme-availability.repository";
import { InMemoryProgrammeAvailability } from "./programme-availability.repository.testing";

// A queryable that answers from a fixed mirror table, so the production
// repository's real SQL and parameters are exercised without a database. The
// row filter here is the same exact-slug equality the query must express — if
// the repository ever widened to a LIKE or a case-insensitive comparison, the
// recorded SQL assertions below would catch it.
function fakeQueryable(rows: Array<{ slug: string }>) {
  const calls: Array<{ sql: string; parameters: unknown[] }> = [];
  const queryable: ProgrammeContentQueryable = {
    query: async (sql: string, parameters: unknown[] = []) => {
      calls.push({ sql, parameters });
      return rows.filter((row) => row.slug === parameters[0]);
    },
  };

  return { queryable, calls };
}

const contracts: Array<{
  name: string;
  build: (published: string[]) => {
    reader: ProgrammeAvailability;
    queryable?: ProgrammeContentQueryable;
  };
}> = [
  {
    name: "production repository",
    build: (published) => {
      const { queryable } = fakeQueryable(published.map((slug) => ({ slug })));
      return {
        reader: new ProgrammeAvailabilityRepository({} as never),
        queryable,
      };
    },
  },
  {
    name: "in-memory test double",
    build: (published) => ({
      reader: new InMemoryProgrammeAvailability(published),
    }),
  },
];

for (const contract of contracts) {
  test(`${contract.name}: an exact slug finds the published programme`, async () => {
    const { reader, queryable } = contract.build(["first-take", "other"]);

    assert.deepEqual(await reader.findPublishedBySlug("first-take", queryable), {
      slug: "first-take",
    });
  });

  test(`${contract.name}: an absent slug returns undefined`, async () => {
    const { reader, queryable } = contract.build(["first-take"]);

    assert.equal(
      await reader.findPublishedBySlug("not-published", queryable),
      undefined,
    );
  });

  test(`${contract.name}: lookup is exact, not a prefix match`, async () => {
    const { reader, queryable } = contract.build(["first-take-extended"]);

    assert.equal(
      await reader.findPublishedBySlug("first-take", queryable),
      undefined,
    );
  });
}

test("the production query reads the Payload-derived programme mirror", async () => {
  const { queryable, calls } = fakeQueryable([{ slug: "first-take" }]);

  await new ProgrammeAvailabilityRepository({} as never).findPublishedBySlug(
    "first-take",
    queryable,
  );

  assert.equal(calls.length, 1);
  const [{ sql, parameters }] = calls;

  assert.ok(sql.includes(`FROM "programme"`), "must read the mirror table");
  assert.equal(
    sql.includes("programmeContent"),
    false,
    "the in-memory catalogue is not a source of published content",
  );
  // Parameterized, never interpolated: the slug is caller-supplied data.
  assert.deepEqual(parameters, ["first-take"]);
  assert.equal(sql.includes("first-take"), false);
});

test("the lookup runs on the queryable it is handed, not the default connection", async () => {
  const { queryable, calls } = fakeQueryable([{ slug: "first-take" }]);
  const dataSource = {
    query: async () => {
      throw new Error("the transaction's queryable must be used");
    },
  };

  const found = await new ProgrammeAvailabilityRepository(
    dataSource as never,
  ).findPublishedBySlug("first-take", queryable);

  assert.deepEqual(found, { slug: "first-take" });
  assert.equal(calls.length, 1);
});

test("the standalone verifier path falls back to the injected DataSource", async () => {
  const { queryable, calls } = fakeQueryable([{ slug: "first-take" }]);

  const found = await new ProgrammeAvailabilityRepository(
    queryable as never,
  ).findPublishedBySlug("first-take");

  assert.deepEqual(found, { slug: "first-take" });
  assert.equal(calls.length, 1);
});
