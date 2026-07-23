import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ContentEngineEventEntity } from "./entities/content-engine-event.entity";
import { EngineFiringLedgerEntity } from "./entities/engine-firing-ledger.entity";
import { FiringLedgerService } from "./firing-ledger.service";

// The Content Engine's runtime side. It owns the event outbox every write path
// emits into, and the firing ledger — the gate the rule evaluator reserves
// against before dispatching any effect.
@Module({
  imports: [
    TypeOrmModule.forFeature([
      ContentEngineEventEntity,
      EngineFiringLedgerEntity,
    ]),
  ],
  providers: [FiringLedgerService],
  exports: [FiringLedgerService],
})
export class ContentEngineModule {}
