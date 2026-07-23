import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ContentEngineEventEntity } from "./entities/content-engine-event.entity";
import { EngineFiringLedgerEntity } from "./entities/engine-firing-ledger.entity";
import { ContentEventDispatcher } from "./event-dispatcher";
import { CONTENT_EVENT_EVALUATOR } from "./event-evaluator.port";
import { ContentEventEmitter } from "./event-emitter";
import { FiringLedgerService } from "./firing-ledger.service";
import { UnavailableContentEventEvaluator } from "./unavailable-event-evaluator";

// The Content Engine's runtime side: the event outbox every write path emits
// into, the dispatcher that delivers those events after commit, and the firing
// ledger — the gate the rule evaluator reserves against before dispatching any
// effect.
//
// CONTENT_EVENT_EVALUATOR is bound to a provider that throws until the real
// rule evaluator exists. That keeps every emitted event `pending` and visible
// rather than delivered into a no-op; see UnavailableContentEventEvaluator.
@Module({
  imports: [
    TypeOrmModule.forFeature([
      ContentEngineEventEntity,
      EngineFiringLedgerEntity,
    ]),
  ],
  providers: [
    ContentEventEmitter,
    ContentEventDispatcher,
    FiringLedgerService,
    UnavailableContentEventEvaluator,
    {
      provide: CONTENT_EVENT_EVALUATOR,
      useExisting: UnavailableContentEventEvaluator,
    },
  ],
  exports: [ContentEventEmitter, ContentEventDispatcher, FiringLedgerService],
})
export class ContentEngineModule {}
