import type { ProgrammeAvailability } from "./programme-availability.repository";

// Deterministic stand-in for service tests: a fixed set of published slugs and
// no database. The queryable an interface caller passes is simply not part of
// this implementation's signature — there is no transaction for it to join.
export class InMemoryProgrammeAvailability implements ProgrammeAvailability {
  readonly lookups: string[] = [];

  private readonly published: Set<string>;

  constructor(published: readonly string[] = []) {
    this.published = new Set(published);
  }

  async findPublishedBySlug(slug: string): Promise<{ slug: string } | undefined> {
    this.lookups.push(slug);

    return this.published.has(slug) ? { slug } : undefined;
  }
}
