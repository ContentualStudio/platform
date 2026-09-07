import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  findTier,
  listTiers,
  tierKeys,
  type BillingTier,
  type TierKey,
} from "./billing-tiers";

/**
 * The one definition every Billing surface reads tiers and offers through.
 *
 * Nothing here reaches Stripe. This module answers "which tiers exist, what
 * do they unlock, which price id does each check out against, and are the
 * offers on" — the live price *amount* is fetched from Stripe by the surface
 * that displays it, against the id this returns.
 */

export interface FoundingOffer {
  readonly enabled: boolean;
  readonly appliesTo: TierKey;
  readonly cohortCap: number;
}

export interface AlphaOffer {
  readonly enabled: boolean;
  readonly discountPercent: number;
  readonly durationMonths: number;
  readonly stripeDiscountId?: string;
}

/**
 * A tier as a pricing page may see it.
 *
 * Deliberately narrower than `BillingTier` plus config: the Stripe price id is
 * a server fact and is not on this shape, so handing a pricing UI the tier
 * list cannot leak it. The client gets the display name, the ordering and the
 * entitlement facts it renders, and the live amount is fetched server-side.
 */
export interface PublicTier {
  readonly key: TierKey;
  readonly displayName: string;
  readonly order: number;
  readonly programmeSet: BillingTier["programmeSet"];
  readonly earlyAccess: boolean;
  readonly analytics: boolean;
  readonly checkout: boolean;
}

@Injectable()
export class BillingConfigService {
  constructor(private readonly config: ConfigService) {}

  /** Whether Stripe is provisioned in this environment. */
  get configured(): boolean {
    return this.config.get<boolean>("billing.configured") ?? false;
  }

  /** Every tier, cheapest first. */
  listTiers(): readonly BillingTier[] {
    return listTiers();
  }

  /** Resolves a tier by key; undefined for anything unrecognised. */
  findTier(key: unknown): BillingTier | undefined {
    return findTier(key);
  }

  /**
   * The Stripe price id a tier checks out against.
   *
   * Undefined for Free, which has no price by design, and for a paid tier
   * whose price is not configured in this environment — the caller must treat
   * both as "cannot check out" rather than assuming a price exists.
   */
  priceIdFor(key: TierKey): string | undefined {
    return this.config.get<Partial<Record<TierKey, string>>>("billing.prices")?.[
      key
    ];
  }

  /** True when this tier can actually be purchased right now. */
  canCheckOut(key: TierKey): boolean {
    return (
      this.configured &&
      (this.findTier(key)?.checkout ?? false) &&
      Boolean(this.priceIdFor(key))
    );
  }

  foundingOffer(): FoundingOffer {
    return (
      this.config.get<FoundingOffer>("billing.offers.founding") ?? {
        enabled: true,
        appliesTo: tierKeys.creator,
        cohortCap: 200,
      }
    );
  }

  /**
   * The alpha-conversion offer.
   *
   * Reported as disabled when no Stripe discount id is configured, however the
   * toggle reads: the discount is applied through that id at Checkout, so
   * without it an "enabled" offer would be advertised and then silently not
   * applied — the customer paying full price after being shown half.
   */
  alphaOffer(): AlphaOffer {
    const offer = this.config.get<AlphaOffer>("billing.offers.alpha") ?? {
      enabled: false,
      discountPercent: 50,
      durationMonths: 3,
    };

    return {
      ...offer,
      enabled: offer.enabled && Boolean(offer.stripeDiscountId),
    };
  }

  /** The tier list a pricing UI may receive, with no price ids on it. */
  publicTiers(): readonly PublicTier[] {
    return this.listTiers().map((entry) => ({
      key: entry.key,
      displayName: entry.displayName,
      order: entry.order,
      programmeSet: entry.programmeSet,
      earlyAccess: entry.earlyAccess,
      analytics: entry.analytics,
      checkout: entry.checkout,
    }));
  }
}
