import { Injectable } from "@nestjs/common";
import type { ContentEvent } from "./content-event";
import type { ContentEventEvaluator } from "./event-evaluator.port";

/**
 * The placeholder bound to CONTENT_EVENT_EVALUATOR until the rule evaluator
 * exists.
 *
 * It throws rather than returning quietly on purpose. A no-op implementation
 * would mark every event delivered and the outbox would drain into nothing —
 * events would be silently discarded, and the first sign of it would be a rule
 * that never fired in production. Throwing keeps every event `pending` and
 * retryable, and makes the missing evaluator visible in the dispatch caller's
 * logs.
 */
@Injectable()
export class UnavailableContentEventEvaluator implements ContentEventEvaluator {
  async evaluate(event: ContentEvent): Promise<void> {
    throw new Error(
      `Content Engine evaluator is not registered; event remains pending. (${event.id})`,
    );
  }
}
