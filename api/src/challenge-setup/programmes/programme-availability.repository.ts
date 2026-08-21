import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import { returnedRows } from "../../content-engine/returned-rows";

// The *minimum* content dependency matching has: "is this slug published?".
// It is deliberately separate from the richer Welcome Page content contract —
// assignment must be able to fail closed on missing content without knowing
// anything about how that content is presented.
export const PROGRAMME_AVAILABILITY = Symbol("PROGRAMME_AVAILABILITY");

// Anything that can run a parameterized query: a DataSource for standalone
// callers, or a transaction's EntityManager so the availability check and the
// assignment write observe the same snapshot. Kept local until the richer
// programme-content repository lands and exports an equivalent contract.
export interface ProgrammeContentQueryable {
  query(sql: string, parameters?: unknown[]): Promise<unknown[]>;
}

export interface ProgrammeAvailability {
  findPublishedBySlug(
    slug: string,
    queryable?: ProgrammeContentQueryable,
  ): Promise<{ slug: string } | undefined>;
}

// Mirror rows exist only for published Payload documents — the projection
// carries a NOT NULL "publishedAt" — so presence in the mirror *is*
// publication. There is no extra status column to filter on, and the in-memory
// catalogue is never consulted: it is authored fixture data, not content.
const FIND_PUBLISHED_PROGRAMME_SQL = `
  SELECT "slug"
  FROM "programme"
  WHERE "slug" = $1
  LIMIT 1
`;

@Injectable()
export class ProgrammeAvailabilityRepository implements ProgrammeAvailability {
  constructor(private readonly dataSource: DataSource) {}

  async findPublishedBySlug(
    slug: string,
    queryable: ProgrammeContentQueryable = this.dataSource,
  ): Promise<{ slug: string } | undefined> {
    const [row] = returnedRows<{ slug: string }>(
      await queryable.query(FIND_PUBLISHED_PROGRAMME_SQL, [slug]),
    );

    return row ? { slug: row.slug } : undefined;
  }
}
