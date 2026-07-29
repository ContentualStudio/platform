import { setTimeout as delay } from "node:timers/promises";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectEntityManager } from "@nestjs/typeorm";
import { EntityManager } from "typeorm";
import { conditionSourceTokens } from "@contentual/content-engine-vocabulary";
import type { EventName } from "@contentual/content-engine-vocabulary";
import { EngineRuleRepository } from "../engine-rule.repository";
import type { RuntimeEngineRule } from "../engine-rule";
import {
  RULE_EVALUATION_OBSERVER,
  type RuleEvaluationObserver,
  type RuleEvaluationStage,
} from "../rule-evaluation-observer.port";
import { RuleFiringService } from "../rule-firing.service";
import { UserAttributeReaderFactory } from "../user-attribute.reader";
import { backfillScannerFor } from "./backfill-scanners";

// Deliberately modest. A backfill competes with live traffic on the same
// Postgres, and it is an operator action with no deadline — there is nothing to
// win by finishing in one minute instead of ten, and a scan that degrades the
// app for real users is a worse outcome than a slow one.
export const backfillDefaults = {
  pageSize: 200,
  pauseMs: 200,
  maxCandidates: 100_000,
} as const;

export interface RuleBackfillOptions {
  readonly pageSize?: number;
  readonly pauseMs?: number;
  readonly maxCandidates?: number;
  // Reports what the run would do without reserving or firing anything.
  readonly dryRun?: boolean;
}

export type BackfillRefusal =
  | { readonly reason: "rule_not_found" }
  | { readonly reason: "rule_inactive" }
  | { readonly reason: "rule_invalid"; readonly detail: string }
  | {
      readonly reason: "unreconstructible_condition";
      readonly detail: string;
    };

export interface RuleBackfillFailure {
  readonly userId: string;
  readonly stage: RuleEvaluationStage;
  readonly error: string;
}

export interface RuleBackfillSummary {
  readonly ruleId: string;
  readonly eventName: EventName;
  /**
   * Counted in candidates, not users. Most families produce one candidate per
   * user, but a per-record family (`programme.completed`, `task.completed`)
   * produces one per stored fact, and `follower.milestone` produces one per
   * tier cleared — so a per-user count would understate the work and make
   * `scanned = fired + skipped + failed` stop holding.
   */
  readonly scanned: number;
  readonly fired: number;
  readonly skipped: number;
  readonly failed: number;
  readonly skippedReasons: Readonly<Record<string, number>>;
  readonly failures: readonly RuleBackfillFailure[];
  readonly stoppedBecause: "exhausted" | "candidate_limit" | "dry_run";
}

export type RuleBackfillResult =
  | { readonly started: false; readonly refusal: BackfillRefusal }
  | { readonly started: true; readonly summary: RuleBackfillSummary };

// Enough to see a pattern in a failing run, few enough that a backfill against
// a broken effect handler does not return a megabyte of identical strings. The
// per-rule error observations carry the rest.
const MAX_REPORTED_FAILURES = 25;

function positive(value: number | undefined, fallback: number): number {
  return Number.isInteger(value) && (value as number) > 0
    ? (value as number)
    : fallback;
}

// Zero is a legitimate pause — an operator running against a quiet replica has
// nothing to throttle for — so this cannot share the guard above.
function nonNegative(value: number | undefined, fallback: number): number {
  return Number.isInteger(value) && (value as number) >= 0
    ? (value as number)
    : fallback;
}

/**
 * Rolls one already-authored rule out to the users whose current state already
 * satisfies it.
 *
 * Firing is forward-only by default, and nothing in this service changes that:
 * activating a rule replays nothing, and this runs only when an operator asks
 * for it, for one rule they name.
 *
 * The rollout is not a replay of history. No outbox row is written and no past
 * event is reconstructed — a scanner reads what is true *now* and the rule is
 * asked about that. A user whose 30-day streak has since lapsed is not a
 * candidate, because the scanner's predicate excludes them, not because
 * anything here filters them out afterwards.
 *
 * Safety comes from the firing ledger rather than from bookkeeping in this
 * service. Every candidate goes through RuleFiringService — the same conditions,
 * the same dedupe key, the same reservation the live evaluator uses — so a user
 * who already fired the rule, live or in a previous run, collides on the unique
 * index and is skipped. Re-running a backfill is therefore safe, and stopping
 * one halfway costs nothing but the work not yet done.
 */
@Injectable()
export class RuleBackfillService {
  private readonly logger = new Logger(RuleBackfillService.name);

  constructor(
    @InjectEntityManager()
    private readonly entityManager: EntityManager,
    private readonly rules: EngineRuleRepository,
    private readonly userAttributes: UserAttributeReaderFactory,
    private readonly firing: RuleFiringService,
    @Inject(RULE_EVALUATION_OBSERVER)
    private readonly observer: RuleEvaluationObserver,
  ) {}

  async run(
    ruleId: string,
    options: RuleBackfillOptions = {},
  ): Promise<RuleBackfillResult> {
    const lookup = await this.rules.findById(ruleId);

    if (!lookup.found) {
      return { started: false, refusal: { reason: "rule_not_found" } };
    }

    // An inactive rule is refused rather than backfilled. Rolling one out would
    // fire effects for a rule that fires for nobody live — and the ledger would
    // then report `already_fired` when it was eventually switched on, so the
    // mistake could not be undone by re-running anything.
    if (!lookup.active) {
      return { started: false, refusal: { reason: "rule_inactive" } };
    }

    if (!lookup.parsed.valid) {
      return {
        started: false,
        refusal: { reason: "rule_invalid", detail: lookup.parsed.reason },
      };
    }

    const rule = lookup.parsed.rule;
    const scanner = backfillScannerFor(rule.triggerEvent);

    const unreadable = rule.conditions.filter(
      (condition) =>
        condition.source === conditionSourceTokens.event &&
        scanner.unreconstructibleFields.includes(condition.field),
    );

    // Refused rather than silently evaluated against a placeholder. The rule is
    // perfectly valid — it just asks a question about the past that current
    // state cannot answer, and guessing would fire effects on a fiction.
    if (unreadable.length > 0) {
      return {
        started: false,
        refusal: {
          reason: "unreconstructible_condition",
          detail:
            `${rule.triggerEvent} cannot be backfilled against ` +
            `${unreadable.map((condition) => condition.field).join(", ")}: ` +
            "the value is not recoverable from current state",
        },
      };
    }

    return { started: true, summary: await this.scan(rule, options) };
  }

  private async scan(
    rule: RuntimeEngineRule,
    options: RuleBackfillOptions,
  ): Promise<RuleBackfillSummary> {
    const scanner = backfillScannerFor(rule.triggerEvent);
    const pageSize = positive(options.pageSize, backfillDefaults.pageSize);
    const pauseMs = nonNegative(options.pauseMs, backfillDefaults.pauseMs);
    const maxCandidates = positive(
      options.maxCandidates,
      backfillDefaults.maxCandidates,
    );

    let scanned = 0;
    let fired = 0;
    let skipped = 0;
    let failed = 0;
    const skippedReasons: Record<string, number> = {};
    const failures: RuleBackfillFailure[] = [];

    let cursor: string | null = null;
    let stoppedBecause: RuleBackfillSummary["stoppedBecause"] = options.dryRun
      ? "dry_run"
      : "exhausted";
    let firstPage = true;

    while (firstPage || cursor !== null) {
      // Paced between pages rather than between candidates: one pause per page
      // is enough to keep the scan off the app's back, and pausing per
      // candidate would make a large family take hours for no extra safety.
      if (!firstPage) {
        await delay(pauseMs);
      }

      firstPage = false;

      const page = await scanner.scanPage(this.entityManager, cursor, pageSize);
      cursor = page.cursor;

      for (const candidate of page.candidates) {
        if (scanned >= maxCandidates) {
          stoppedBecause = "candidate_limit";
          break;
        }

        scanned += 1;

        // Counted, then dropped. A dry run still walks the scanners so the
        // reported reach is the real one, but it reserves nothing — so it
        // cannot leave a half-claimed ledger row behind for the real run to
        // trip over.
        if (options.dryRun) {
          continue;
        }

        // A reader per candidate, not per run. The live evaluator shares one
        // across the rules of a single event because they all concern one user;
        // a backfill walks every user, and a shared reader would accumulate an
        // attribute cache the size of the user table.
        const reader = this.userAttributes.forEvaluation();
        const result = await this.firing.fire(rule, candidate, reader);

        if (result.outcome === "fired") {
          fired += 1;
          continue;
        }

        if (result.outcome === "skipped") {
          skipped += 1;
          skippedReasons[result.reason] =
            (skippedReasons[result.reason] ?? 0) + 1;
          continue;
        }

        failed += 1;

        if (failures.length < MAX_REPORTED_FAILURES) {
          failures.push({
            userId: candidate.userId,
            stage: result.stage,
            error: result.error,
          });
        }

        await this.report(() =>
          this.observer.recordRuleError({
            eventId: candidate.id,
            eventName: candidate.eventName,
            userId: candidate.userId,
            ruleId: rule.id,
            stage: result.stage,
            error: result.error,
          }),
        );
      }

      if (stoppedBecause === "candidate_limit") {
        break;
      }
    }

    const summary: RuleBackfillSummary = {
      ruleId: rule.id,
      eventName: rule.triggerEvent,
      scanned,
      fired,
      skipped,
      failed,
      skippedReasons,
      failures,
      stoppedBecause,
    };

    await this.report(() =>
      this.observer.recordBackfill({
        ruleId: summary.ruleId,
        eventName: summary.eventName,
        scanned: summary.scanned,
        fired: summary.fired,
        skipped: summary.skipped,
        failed: summary.failed,
        skippedReasons: summary.skippedReasons,
        stoppedBecause: summary.stoppedBecause,
      }),
    );

    return summary;
  }

  // Observation never changes what the backfill did, for the same reason it
  // never changes what an evaluation did: an analytics outage must not turn
  // into a failed rollout.
  private async report(send: () => Promise<void>): Promise<void> {
    try {
      await send();
    } catch (error) {
      this.logger.warn(
        `Backfill observation failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
