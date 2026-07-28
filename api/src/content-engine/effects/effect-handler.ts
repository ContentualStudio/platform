import type { EntityManager } from "typeorm";
import type { EffectDispatchInput } from "../effect-dispatcher.port";
import { EffectParameterError } from "./effect-parameters";
import { returnedRows } from "../returned-rows";

/**
 * One effect type's write.
 *
 * A handler receives a transaction manager rather than opening its own. The
 * dispatcher completes the firing ledger in that same transaction, so an effect
 * and its fired-mark commit together or not at all — the contract
 * FiringLedgerService describes. A handler that managed its own transaction
 * could commit an effect whose reservation was then refused, and the effect
 * would run twice.
 */
export interface ContentEngineEffectHandler {
  write(manager: EntityManager, input: EffectDispatchInput): Promise<void>;
}

// Targets live in CMS-owned mirrors that synchronise independently of firings,
// so existence is checked at execution time rather than by a foreign key.
export async function assertTargetExists(
  manager: EntityManager,
  options: {
    table: string;
    sourceDocumentId: string;
    effectType: string;
    requireActive: boolean;
  },
): Promise<void> {
  const activeClause = options.requireActive ? ` AND "active" = true` : "";

  const rows = returnedRows<{ exists: number }>(
    await manager.query(
      `SELECT 1 AS "exists" FROM "${options.table}"
        WHERE "sourceDocumentId" = $1${activeClause}`,
      [options.sourceDocumentId],
    ),
  );

  if (rows.length === 0) {
    throw new EffectParameterError(
      `${options.effectType} target ${options.sourceDocumentId} is not ` +
        `${options.requireActive ? "an active" : "a known"} ${options.table} entry`,
    );
  }
}
