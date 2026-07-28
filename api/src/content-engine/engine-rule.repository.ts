import { Injectable } from "@nestjs/common";
import { InjectEntityManager } from "@nestjs/typeorm";
import { EntityManager } from "typeorm";
import type { EventName } from "@contentual/content-engine-vocabulary";
import {
  parseRuntimeEngineRule,
  type RuntimeEngineRule,
  type RuntimeRuleParseResult,
} from "./engine-rule";
import { returnedRows } from "./returned-rows";

export type InvalidRule = Extract<RuntimeRuleParseResult, { valid: false }>;

export interface SelectedRules {
  readonly valid: readonly RuntimeEngineRule[];
  readonly invalid: readonly InvalidRule[];
}

// `engine_rules` is a CMS-owned mirror: the API credential holds SELECT on it
// and nothing more. Ordering by "sourceDocumentId" is what makes an evaluation
// run deterministic — without it Postgres may return rules in any order, and a
// replayed event could reserve firings in a different sequence than the first
// run did.
const ACTIVE_BY_TRIGGER_SQL = `
  SELECT "sourceDocumentId", "key", "triggerEvent", "conditions",
         "effectType", "effectParams", "dedupeScope"
  FROM "engine_rules"
  WHERE "active" = true AND "triggerEvent" = $1
  ORDER BY "sourceDocumentId" ASC
`;

/**
 * Reads the active rules listening for one event.
 *
 * There is deliberately no `engine_rules` entity. An entity would advertise a
 * repository with save/delete on a table this service must never write, and
 * TypeORM's schema tooling would then treat a CMS-owned table as ours to
 * migrate. Raw parameterised SELECT keeps the read-only boundary visible.
 */
@Injectable()
export class EngineRuleRepository {
  constructor(
    @InjectEntityManager()
    private readonly entityManager: EntityManager,
  ) {}

  async findActiveByTrigger(eventName: EventName): Promise<SelectedRules> {
    const rows = returnedRows<unknown>(
      await this.entityManager.query(ACTIVE_BY_TRIGGER_SQL, [eventName]),
    );

    const valid: RuntimeEngineRule[] = [];
    const invalid: InvalidRule[] = [];

    // Parsed here rather than in the evaluator so a malformed row is separated
    // from usable ones at the boundary it entered through.
    for (const row of rows) {
      const parsed = parseRuntimeEngineRule(row);

      if (parsed.valid) {
        valid.push(parsed.rule);
      } else {
        invalid.push(parsed);
      }
    }

    return { valid, invalid };
  }
}
