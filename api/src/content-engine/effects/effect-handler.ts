import type { EntityManager } from "typeorm";
import type { EffectDispatchInput } from "../effect-dispatcher.port";
import { returnedRows } from "../returned-rows";

/**
 * The effect's target is not in the local mirror yet, or is not active.
 *
 * Deliberately *not* a PermanentEffectError. The rule mirror and the
 * programme/badge/call-type mirrors synchronise from the CMS independently, on
 * a job that drains about once a minute, so a rule can legitimately land in app
 * Postgres before the target it names. Treating that ordinary race as permanent
 * would acknowledge the event and lose the effect for good.
 *
 * Retrying costs a backed-off redelivery and resolves itself once the target's
 * mirror job lands. A target that never arrives — deleted, or unpublished on
 * purpose — retries until the event's backoff makes it cheap, which is the
 * right trade against silently dropping a badge.
 */
export class EffectTargetUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EffectTargetUnavailableError";
  }
}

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
// so existence is checked at execution time rather than by a foreign key — and
// a failed check is a timing question, not an authoring one.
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
    throw new EffectTargetUnavailableError(
      `${options.effectType} target ${options.sourceDocumentId} is not ` +
        `${options.requireActive ? "an active" : "a known"} ${options.table} entry`,
    );
  }
}
