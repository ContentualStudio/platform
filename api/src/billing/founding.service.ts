import { Injectable } from "@nestjs/common";
import type { SqlQueryable } from "../database/queryable";
import { BillingConfigService } from "./billing-config.service";
import { BillingRepository } from "./billing.repository";
import type { TierKey } from "./billing-tiers";

export interface FoundingAvailability {
  readonly enabled: boolean;
  readonly appliesTo: TierKey;
  readonly cohortCap: number;
  readonly claimed: number;
  /** True only when a purchase right now would actually be granted. */
  readonly available: boolean;
}

/**
 * The founding-creator offer: who may still claim it, and the at-purchase
 * grant.
 *
 * Presentation and enforcement read the same availability, so the upgrade
 * screen shows the offer only when the guard would honour it. The one gap is
 * unavoidable: a Checkout session created while a seat was free can complete
 * after the cohort filled. That purchase is still charged at the founding
 * price Stripe was told to sell, and is reported so the team can decide —
 * see StripeWebhookService.
 */
@Injectable()
export class FoundingService {
  constructor(
    private readonly config: BillingConfigService,
    private readonly repository: BillingRepository,
  ) {}

  async availability(queryable?: SqlQueryable): Promise<FoundingAvailability> {
    const offer = this.config.foundingOffer();
    const claimed = await this.repository.foundingClaimed(queryable);
    const sellable = Boolean(offer.priceId) && this.config.configured;

    return {
      enabled: offer.enabled && sellable,
      appliesTo: offer.appliesTo,
      cohortCap: offer.cohortCap,
      claimed,
      available: offer.enabled && sellable && claimed < offer.cohortCap,
    };
  }

  /** Whether a Stripe price is the founding price. */
  isFoundingPrice(priceId: string | null | undefined): boolean {
    const founding = this.config.foundingOffer().priceId;

    return Boolean(priceId && founding && priceId === founding);
  }

  /**
   * Grants founding status inside the caller's transaction, if a seat
   * remains. Idempotent per user: an account already flagged keeps its seat
   * and takes no second one.
   */
  async grantInTransaction(
    queryable: SqlQueryable,
    input: {
      userId: string;
      lockedPrice: { amount: number | null; currency: string | null };
      at: Date;
    },
  ): Promise<"granted" | "already" | "cohort_full"> {
    const account = await this.repository.findAccountForUpdate(
      input.userId,
      queryable,
    );

    if (account?.isFoundingCreator) {
      return "already";
    }

    const claimed = await this.repository.claimFoundingSeat(
      this.config.foundingOffer().cohortCap,
      queryable,
    );

    if (!claimed) {
      return "cohort_full";
    }

    await this.repository.grantFounding(
      input.userId,
      input.lockedPrice,
      input.at,
      queryable,
    );

    return "granted";
  }
}
