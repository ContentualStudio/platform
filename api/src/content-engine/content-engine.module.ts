import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EngineFiringLedgerEntity } from "./entities/engine-firing-ledger.entity";
import { FiringLedgerService } from "./firing-ledger.service";

// The Content Engine's runtime side. Today it owns only the firing ledger — the
// gate the rule evaluator reserves against before dispatching any effect.
@Module({
  imports: [TypeOrmModule.forFeature([EngineFiringLedgerEntity])],
  providers: [FiringLedgerService],
  exports: [FiringLedgerService],
})
export class ContentEngineModule {}
