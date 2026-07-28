import { Inject, Injectable, Logger } from "@nestjs/common";
import type { ContentEvent } from "./content-event";
import { EngineRuleRepository } from "./engine-rule.repository";
import type { RuntimeEngineRule } from "./engine-rule";
import {
  CONTENT_ENGINE_EFFECT_DISPATCHER,
  type ContentEngineEffectDispatcher,
} from "./effect-dispatcher.port";
import type { ContentEventEvaluator } from "./event-evaluator.port";
import { FiringLedgerService } from "./firing-ledger.service";
import { qualifiesRule } from "./rule-condition-evaluator";
import {
  RULE_EVALUATION_OBSERVER,
  ruleEvaluationStages,
  type RuleEvaluationObserver,
  type RuleEvaluationStage,
} from "./rule-evaluation-observer.port";
import { UserAttributeReaderFactory } from "./user-attribute.reader";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// Only the validated payload may supply the programme a firing is scoped to.
// Effect parameters are authored text and could name any programme, so letting
// them decide the dedupe key would let an author widen or narrow another rule's
// dedupe scope by accident.
function programmeIdFrom(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  if (!Object.prototype.hasOwnProperty.call(payload, "programmeId")) {
    return null;
  }

  const value = (payload as Record<string, unknown>).programmeId;

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed ? trimmed : null;
}

/**
 * Evaluates every active rule listening for one delivered event.
 *
 * Rules are independent. A malformed mirror row, an unusable condition, a
 * reservation somebody else holds, or a handler that throws affects exactly one
 * rule — the rules after it still run. That isolation is the point: rules are
 * authored separately by people who cannot see each other's work, so one bad
 * rule must not be able to silence the rest.
 *
 * Only the inability to establish the run at all (selecting rules) rejects.
 * The dispatcher reads a rejection as "leave this event pending and retry", so
 * anything swallowed here is a decision that retrying would not help.
 *
 * This never marks a reservation fired. Completion belongs to the effect
 * handler, which alone knows whether its write can share a transaction with the
 * fired-mark — see FiringLedgerService.
 */
@Injectable()
export class RuleEvaluatorService implements ContentEventEvaluator {
  private readonly logger = new Logger(RuleEvaluatorService.name);

  constructor(
    private readonly rules: EngineRuleRepository,
    private readonly userAttributes: UserAttributeReaderFactory,
    private readonly ledger: FiringLedgerService,
    @Inject(CONTENT_ENGINE_EFFECT_DISPATCHER)
    private readonly effects: ContentEngineEffectDispatcher,
    @Inject(RULE_EVALUATION_OBSERVER)
    private readonly observer: RuleEvaluationObserver,
  ) {}

  async evaluate(event: ContentEvent): Promise<void> {
    // Deliberately unguarded: if the rules cannot be read, no rule has been
    // considered and the event has not been evaluated. Swallowing that would
    // mark the event delivered and lose every effect it should have caused.
    const selected = await this.rules.findActiveByTrigger(event.eventName);

    const reader = this.userAttributes.forEvaluation();

    const consideredRuleIds: string[] = [];
    const qualifiedRuleIds: string[] = [];
    const firedRuleIds: string[] = [];
    const skipped: { ruleId: string; reason: string }[] = [];
    const failed: { ruleId: string; stage: string; error: string }[] = [];

    const fail = async (
      ruleId: string,
      stage: RuleEvaluationStage,
      error: string,
    ) => {
      failed.push({ ruleId, stage, error });
      await this.reportRuleError(event, ruleId, stage, error);
    };

    for (const invalid of selected.invalid) {
      consideredRuleIds.push(invalid.ruleId);
      await fail(invalid.ruleId, ruleEvaluationStages.parse, invalid.reason);
    }

    for (const rule of selected.valid) {
      consideredRuleIds.push(rule.id);

      const qualification = await this.qualify(rule, event, reader);

      if (qualification.outcome === "error") {
        await fail(
          rule.id,
          ruleEvaluationStages.condition,
          qualification.error,
        );
        continue;
      }

      if (!qualification.qualified) {
        skipped.push({ ruleId: rule.id, reason: qualification.reason });
        continue;
      }

      qualifiedRuleIds.push(rule.id);

      let reservation;
      try {
        reservation = await this.ledger.reserve({
          ruleId: rule.id,
          userId: event.userId,
          dedupeScope: rule.dedupeScope,
          programmeId: programmeIdFrom(event.payload),
          eventId: event.id,
        });
      } catch (error) {
        await fail(
          rule.id,
          ruleEvaluationStages.reserve,
          errorMessage(error),
        );
        continue;
      }

      // The gate. A replayed event, a concurrent worker, or a firing that
      // already happened all land here, and none of them may run the effect.
      if (!reservation.fresh) {
        skipped.push({ ruleId: rule.id, reason: reservation.reason });
        continue;
      }

      try {
        await this.effects.dispatch({ rule, event, reservation });
        firedRuleIds.push(rule.id);
      } catch (error) {
        // The reservation is left exactly as the handler found it. Marking it
        // fired here would claim an effect that did not happen; releasing it
        // would race the handler's own retry. The ledger's lease expiry is the
        // only correct arbiter.
        await fail(rule.id, ruleEvaluationStages.effect, errorMessage(error));
      }
    }

    await this.report(() =>
      this.observer.record({
        eventId: event.id,
        eventName: event.eventName,
        userId: event.userId,
        consideredRuleIds,
        qualifiedRuleIds,
        firedRuleIds,
        skipped,
        failed,
      }),
    );
  }

  private async qualify(
    rule: RuntimeEngineRule,
    event: ContentEvent,
    reader: ReturnType<UserAttributeReaderFactory["forEvaluation"]>,
  ): Promise<
    | { outcome: "ok"; qualified: true }
    | { outcome: "ok"; qualified: false; reason: string }
    | { outcome: "error"; error: string }
  > {
    try {
      const qualification = await qualifiesRule(rule, event, reader);

      if (qualification.qualifies) {
        return { outcome: "ok", qualified: true };
      }

      return {
        outcome: "ok",
        qualified: false,
        reason: qualification.detail
          ? `${qualification.reason}: ${qualification.detail}`
          : qualification.reason,
      };
    } catch (error) {
      return { outcome: "error", error: errorMessage(error) };
    }
  }

  private async reportRuleError(
    event: ContentEvent,
    ruleId: string,
    stage: RuleEvaluationStage,
    error: string,
  ): Promise<void> {
    await this.report(() =>
      this.observer.recordRuleError({
        eventId: event.id,
        eventName: event.eventName,
        userId: event.userId,
        ruleId,
        stage,
        error,
      }),
    );
  }

  // Observation is never allowed to change what the evaluator did. An observer
  // that throws is a broken observer, not a failed evaluation.
  private async report(send: () => Promise<void>): Promise<void> {
    try {
      await send();
    } catch (error) {
      this.logger.warn(
        `Rule evaluation observation failed: ${errorMessage(error)}`,
      );
    }
  }
}
