import {
  Injectable,
  Logger,
  Optional,
  type OnApplicationShutdown,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PostHog } from "posthog-node";
import type {
  RuleBackfillObservation,
  RuleEvaluationObservation,
  RuleEvaluationObserver,
  RuleEvaluationRuleError,
} from "./rule-evaluation-observer.port";

export const ruleEvaluationEventNames = {
  evaluation: "content_engine_evaluation",
  ruleError: "content_engine_rule_error",
  backfill: "content_engine_backfill",
} as const;

// A backfill is an operator action, not a user's, so it is captured against a
// fixed operational identity rather than against whichever user happened to be
// scanned. Attributing it to a real user would put an admin's decision in that
// person's analytics timeline.
const BACKFILL_DISTINCT_ID = "content-engine-backfill";

// The subset of posthog-node this observer uses. Depending on the shape rather
// than the class keeps the client fakeable in tests without a network stub.
export interface PostHogCapture {
  capture(input: {
    distinctId: string;
    event: string;
    properties?: Record<string, unknown>;
  }): void;
  shutdown(): Promise<void>;
}

/**
 * Reports evaluation runs to PostHog, and swallows its own failures.
 *
 * Best-effort is the whole contract. The dispatcher treats a thrown evaluation
 * as "leave the event pending and retry", so an observer that propagated a
 * PostHog timeout would stall event delivery behind an analytics outage — and
 * a retry would re-run every effect that had already fired. Failures are logged
 * and dropped instead.
 *
 * Captured properties are rule identifiers, counts and reasons only. Condition
 * values, effect parameters and event payloads never leave the API.
 */
@Injectable()
export class PostHogRuleEvaluationObserver
  implements RuleEvaluationObserver, OnApplicationShutdown
{
  private readonly logger = new Logger(PostHogRuleEvaluationObserver.name);
  private readonly client: PostHogCapture | null;

  // The client is a test seam, never a provider. Without @Optional() Nest sees
  // a second constructor parameter, tries to resolve PostHogCapture from the
  // module, finds nothing, and the application fails to boot.
  constructor(
    configService: ConfigService,
    @Optional() client?: PostHogCapture,
  ) {
    if (client) {
      this.client = client;
      return;
    }

    const apiKey = configService.get<string>(
      "contentEngineObservability.posthog.apiKey",
    );
    const host = configService.get<string>(
      "contentEngineObservability.posthog.host",
    );

    // No key means no client at all, rather than a client that fails on every
    // send: local and CI runs must exercise the evaluator without a credential.
    this.client = apiKey ? new PostHog(apiKey, { host }) : null;
  }

  async record(summary: RuleEvaluationObservation): Promise<void> {
    this.capture(summary.userId, ruleEvaluationEventNames.evaluation, {
      eventId: summary.eventId,
      eventName: summary.eventName,
      consideredRuleIds: summary.consideredRuleIds,
      qualifiedRuleIds: summary.qualifiedRuleIds,
      firedRuleIds: summary.firedRuleIds,
      consideredCount: summary.consideredRuleIds.length,
      qualifiedCount: summary.qualifiedRuleIds.length,
      firedCount: summary.firedRuleIds.length,
      skipped: summary.skipped,
      failed: summary.failed,
      skippedCount: summary.skipped.length,
      failedCount: summary.failed.length,
    });
  }

  async recordRuleError(input: RuleEvaluationRuleError): Promise<void> {
    this.capture(input.userId, ruleEvaluationEventNames.ruleError, {
      eventId: input.eventId,
      eventName: input.eventName,
      ruleId: input.ruleId,
      stage: input.stage,
      error: input.error,
    });
  }

  async recordBackfill(summary: RuleBackfillObservation): Promise<void> {
    this.capture(BACKFILL_DISTINCT_ID, ruleEvaluationEventNames.backfill, {
      runId: summary.runId,
      ruleId: summary.ruleId,
      eventName: summary.eventName,
      usersInScope: summary.usersInScope,
      usersFired: summary.usersFired,
      usersSkipped: summary.usersSkipped,
      usersFailed: summary.usersFailed,
      candidatesScanned: summary.candidatesScanned,
      candidatesFired: summary.candidatesFired,
      candidatesSkipped: summary.candidatesSkipped,
      candidatesFailed: summary.candidatesFailed,
      skippedReasons: summary.skippedReasons,
      stoppedBecause: summary.stoppedBecause,
    });
  }

  // posthog-node batches captures and flushes them on a timer, so a process
  // that exits without flushing drops whatever is still queued. Railway sends
  // SIGTERM on every deploy, which is exactly when an evaluation run is most
  // likely to be mid-batch.
  //
  // This must be a Nest lifecycle method, not a plain shutdown(): Nest only
  // calls hooks it knows about. It also only calls them on a signal when
  // main.ts has run app.enableShutdownHooks().
  async onApplicationShutdown(): Promise<void> {
    try {
      await this.client?.shutdown();
    } catch (error) {
      this.logger.warn(`PostHog shutdown failed: ${String(error)}`);
    }
  }

  private capture(
    distinctId: string,
    event: string,
    properties: Record<string, unknown>,
  ): void {
    if (!this.client) {
      return;
    }

    try {
      this.client.capture({ distinctId, event, properties });
    } catch (error) {
      this.logger.warn(`PostHog capture failed for ${event}: ${String(error)}`);
    }
  }
}
