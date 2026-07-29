import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module";
import { RuleBackfillService } from "../content-engine/backfill/rule-backfill.service";
import type {
  BackfillRefusal,
  RuleBackfillSummary,
} from "../content-engine/backfill/rule-backfill.service";

/**
 * Rolls one already-authored rule out to the users who already qualify for it.
 *
 * Firing is forward-only: activating a rule in the CMS fires it on subsequent
 * events and replays nothing. This is the deliberate catch-up, run by an
 * operator, for one rule at a time. The admin engine view will eventually
 * invoke RuleBackfillService directly; this is how it is reached until then.
 *
 * Safe to re-run and safe to stop. Every candidate goes through the same
 * conditions, dedupe key and ledger reservation as a live firing, so a user who
 * already fired the rule is skipped rather than fired twice, and a run
 * interrupted halfway simply leaves work for the next one.
 *
 *   yarn workspace @contentual/api backfill:rule -- --rule <sourceDocumentId> --dry-run
 *   yarn workspace @contentual/api backfill:rule -- --rule <sourceDocumentId>
 *   yarn workspace @contentual/api backfill:rule -- --rule <id> --page 100 --pause 500 --max 5000
 *
 * Start with --dry-run. It walks the same scanners and reports the same reach
 * without reserving or firing anything.
 */

interface Options {
  ruleId: string | null;
  pageSize?: number;
  pauseMs?: number;
  maxCandidates?: number;
  dryRun: boolean;
}

function parseOptions(argv: readonly string[]): Options {
  const value = (flag: string): string | undefined => {
    const index = argv.indexOf(flag);
    return index === -1 ? undefined : argv[index + 1];
  };

  const number = (raw: string | undefined): number | undefined => {
    const parsed = Number(raw);
    return raw !== undefined && Number.isInteger(parsed) ? parsed : undefined;
  };

  return {
    ruleId: value("--rule")?.trim() || null,
    pageSize: number(value("--page")),
    pauseMs: number(value("--pause")),
    maxCandidates: number(value("--max")),
    dryRun: argv.includes("--dry-run"),
  };
}

function explain(refusal: BackfillRefusal): string {
  switch (refusal.reason) {
    case "rule_not_found":
      return "no rule with that sourceDocumentId is mirrored in app Postgres";
    case "rule_inactive":
      return "that rule is switched off; activate it in the CMS first";
    case "rule_invalid":
      return `that rule's mirrored row does not parse: ${refusal.detail}`;
    case "unreconstructible_condition":
      return refusal.detail;
  }
}

function report(summary: RuleBackfillSummary): void {
  const reasons = Object.entries(summary.skippedReasons)
    .map(([reason, count]) => `${reason}=${count}`)
    .join(" ");

  console.log(
    `[backfill] rule=${summary.ruleId} event=${summary.eventName} ` +
      `scanned=${summary.scanned} fired=${summary.fired} ` +
      `skipped=${summary.skipped} failed=${summary.failed} ` +
      `stopped=${summary.stoppedBecause}`,
  );

  if (reasons) {
    console.log(`[backfill] skipped: ${reasons}`);
  }

  for (const failure of summary.failures) {
    console.log(
      `[backfill] failed user=${failure.userId} stage=${failure.stage}: ${failure.error}`,
    );
  }

  if (summary.stoppedBecause === "candidate_limit") {
    console.log(
      "[backfill] stopped at the candidate limit; re-run to continue where this left off",
    );
  }
}

async function main(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));

  if (!options.ruleId) {
    console.error("[backfill] --rule <sourceDocumentId> is required");
    process.exitCode = 1;
    return;
  }

  // A full application context, so the rollout runs through exactly the
  // providers production uses — the real rule mirror, the real ledger and the
  // real effect handlers.
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ["error", "warn"],
  });

  try {
    const result = await app.get(RuleBackfillService).run(options.ruleId, {
      pageSize: options.pageSize,
      pauseMs: options.pauseMs,
      maxCandidates: options.maxCandidates,
      dryRun: options.dryRun,
    });

    if (!result.started) {
      console.error(`[backfill] refused: ${explain(result.refusal)}`);
      process.exitCode = 1;
      return;
    }

    if (options.dryRun) {
      console.log("[backfill] dry run: nothing was reserved or fired");
    }

    report(result.summary);

    // A report, not a crash. The rule fired for everyone it could; the failures
    // are named above and re-running is safe.
    if (result.summary.failed > 0) {
      console.log(
        "[backfill] some candidates failed; re-running skips everyone who already fired",
      );
    }
  } finally {
    // Closing runs the shutdown hooks, which flush queued PostHog events.
    await app.close();
  }
}

void main().catch((error: unknown) => {
  console.error("[backfill] aborted:", error);
  process.exitCode = 1;
});
