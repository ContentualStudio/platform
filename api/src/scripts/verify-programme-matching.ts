import "reflect-metadata";
import type { ProgrammeAvailability } from "../challenge-setup/programmes/programme-availability.repository";
import { ProgrammeAvailabilityRepository } from "../challenge-setup/programmes/programme-availability.repository";
import { programmeMatchingConfig } from "../challenge-setup/programmes/programme-matching.config";
import dataSource from "../database/data-source";

// Pre-deploy gate: prove every programme the released tree can return exists
// as published content. A slug that resolves in code but not in the mirror is
// a 500 for every user who completes onboarding, so it is worth one query per
// slug before a release rather than an incident afterwards.

// Only the two things verification actually reads. Taking the whole
// DecisionTree would drag its input type parameter in for no reason — the
// verifier never evaluates anything.
export interface VerifiableConfiguration {
  readonly version: string;
  reachableSlugs(): string[];
}

export interface MatchingVerificationReport {
  ok: boolean;
  algorithmVersion: string;
  checked: string[];
  missing: string[];
}

export async function verifyProgrammeMatching(
  tree: VerifiableConfiguration,
  availability: ProgrammeAvailability,
): Promise<MatchingVerificationReport> {
  const checked = tree.reachableSlugs();
  const missing: string[] = [];

  for (const slug of checked) {
    if (!(await availability.findPublishedBySlug(slug))) {
      missing.push(slug);
    }
  }

  return {
    ok: missing.length === 0,
    algorithmVersion: tree.version,
    checked,
    missing,
  };
}

async function main(): Promise<void> {
  await dataSource.initialize();

  try {
    const report = await verifyProgrammeMatching(
      programmeMatchingConfig,
      new ProgrammeAvailabilityRepository(dataSource),
    );

    console.log(`algorithm version: ${report.algorithmVersion}`);
    console.log(`catch-all leaf:    ${programmeMatchingConfig.catchAll.leafId}`);

    for (const slug of report.checked) {
      const published = !report.missing.includes(slug);
      console.log(`  ${published ? "published" : "MISSING  "}  ${slug}`);
    }

    if (!report.ok) {
      console.error(
        `\n${report.missing.length} configured programme(s) are not published: ${report.missing.join(", ")}`,
      );
      process.exitCode = 1;
      return;
    }

    console.log("\nEvery configured programme is published.");
  } finally {
    await dataSource.destroy();
  }
}

// Only self-executes when run as a script, so the test can import the pure
// verification function without opening a database connection.
if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
