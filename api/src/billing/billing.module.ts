import { Module } from "@nestjs/common";
import { BillingConfigService } from "./billing-config.service";

/**
 * The billing vocabulary. Configuration and lookup only — no Stripe client
 * and no routes; the surfaces that check out, display prices or enforce
 * entitlements import this and add their own.
 */
@Module({
  providers: [BillingConfigService],
  exports: [BillingConfigService],
})
export class BillingModule {}
