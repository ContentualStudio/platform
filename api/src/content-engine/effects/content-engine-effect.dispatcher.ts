import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import {
  effectTypeTokens,
  type EffectType,
} from "@contentual/content-engine-vocabulary";
import type {
  ContentEngineEffectDispatcher,
  EffectDispatchInput,
} from "../effect-dispatcher.port";
import { FiringLedgerService } from "../firing-ledger.service";
import type { ContentEngineEffectHandler } from "./effect-handler";
import { EffectParameterError } from "./effect-parameters";
import {
  AwardBadgeHandler,
  InAppMessageHandler,
  PromptCallHandler,
  SuggestProgrammeHandler,
  UnlockProgrammeHandler,
} from "./effect-handlers";

/**
 * Routes a fresh reservation to the handler for its effect type.
 *
 * The handler's write and the ledger completion share one transaction. That is
 * the whole reason this class exists rather than each handler managing itself:
 * an effect that committed while its fired-mark failed would be re-run by the
 * next holder of the lease, and the user would get the badge twice.
 *
 * `grant_call` has no handler by design. It is rejected at author time, so a
 * rule carrying it in the mirror is a rule that should not exist — it is
 * reported and never executed rather than being given a quiet no-op.
 */
@Injectable()
export class ContentEngineEffectRouter implements ContentEngineEffectDispatcher {
  private readonly handlers: Partial<
    Record<EffectType, ContentEngineEffectHandler>
  >;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly ledger: FiringLedgerService,
    suggestProgramme: SuggestProgrammeHandler,
    unlockProgramme: UnlockProgrammeHandler,
    promptCall: PromptCallHandler,
    awardBadge: AwardBadgeHandler,
    inAppMessage: InAppMessageHandler,
  ) {
    this.handlers = {
      [effectTypeTokens.suggestProgramme]: suggestProgramme,
      [effectTypeTokens.unlockProgramme]: unlockProgramme,
      [effectTypeTokens.promptCall]: promptCall,
      [effectTypeTokens.awardBadge]: awardBadge,
      [effectTypeTokens.inAppMessage]: inAppMessage,
    };
  }

  async dispatch(input: EffectDispatchInput): Promise<void> {
    const handler = this.handlers[input.rule.effectType];

    if (!handler) {
      throw new EffectParameterError(
        `${input.rule.effectType} has no effect handler and must not run`,
      );
    }

    await this.dataSource.transaction(async (manager) => {
      await handler.write(manager, input);

      // Throws on anything but a clean completion, which rolls the effect back
      // with it. A handler whose lease was taken over must leave nothing
      // behind.
      await this.ledger.markFiredOrThrow(
        input.event.userId,
        input.reservation.ledgerId,
        input.reservation.leaseToken,
        manager,
      );
    });
  }
}
