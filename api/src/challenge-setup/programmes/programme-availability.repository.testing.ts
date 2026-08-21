import type {
  ProgrammeAvailability,
  ProgrammeContentQueryable,
} from "./programme-availability.repository";

// Deterministic stand-in for service tests: a fixed set of published slugs and
// no database. It ignores the queryable on purpose — callers still pass the
// transaction's manager through, and the double must not care which one it is.
export class InMemoryProgrammeAvailability implements ProgrammeAvailability {
  readonly lookups: string[] = [];

  private readonly published: Set<string>;

  constructor(published: readonly string[] = []) {
    this.published = new Set(published);
  }

  async findPublishedBySlug(
    slug: string,
    _queryable?: ProgrammeContentQueryable,
  ): Promise<{ slug: string } | undefined> {
    void _queryable;
    this.lookups.push(slug);

    return this.published.has(slug) ? { slug } : undefined;
  }
}
