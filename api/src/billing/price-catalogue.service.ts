import { Inject, Injectable, Logger } from "@nestjs/common";
import { BillingConfigService, type PublicTier } from "./billing-config.service";
import { tierKeys } from "./billing-tiers";
import { FoundingService } from "./founding.service";
import {
  STRIPE_GATEWAY,
  type StripeGateway,
  type StripePriceSummary,
} from "./stripe-gateway.port";

export interface PublicPrice {
  /** Minor units. */
  readonly amount: number;
  readonly currency: string;
  readonly interval: StripePriceSummary["interval"];
}

export interface PublicTierWithPrice extends PublicTier {
  /** Null while prices are unavailable, or for Free. */
  readonly price: PublicPrice | null;
}

export interface PublicBillingCatalogue {
  readonly configured: boolean;
  readonly tiers: readonly PublicTierWithPrice[];
  readonly offers: {
    readonly founding: {
      readonly available: boolean;
      readonly appliesTo: string;
      readonly price: PublicPrice | null;
    };
    readonly alpha: {
      readonly enabled: boolean;
      readonly discountPercent: number;
      readonly durationMonths: number;
    };
  };
}

const PRICE_CACHE_MS = 5 * 60_000;

/**
 * The pricing table: tiers from configuration, amounts from Stripe.
 *
 * Prices are cached for a few minutes because every pricing surface — the
 * account page, the public landing page — would otherwise call Stripe on
 * every render. A reprice in Stripe shows up within the cache window, which
 * is the trade the blueprint asked for: change a price without a deploy.
 *
 * A paid tier with no configured price is left out entirely rather than
 * shown without a number: an unpriced Pro is a tier the product has not
 * launched yet, not a tier that is temporarily unavailable.
 */
@Injectable()
export class PriceCatalogueService {
  private readonly logger = new Logger(PriceCatalogueService.name);
  private readonly cache = new Map<
    string,
    { expiresAt: number; price: StripePriceSummary | undefined }
  >();

  constructor(
    private readonly config: BillingConfigService,
    private readonly founding: FoundingService,
    @Inject(STRIPE_GATEWAY) private readonly gateway: StripeGateway,
  ) {}

  async catalogue(): Promise<PublicBillingCatalogue> {
    const tiers: PublicTierWithPrice[] = [];

    for (const entry of this.config.publicTiers()) {
      if (entry.key === tierKeys.free) {
        tiers.push({ ...entry, price: null });
        continue;
      }

      const priceId = this.config.priceIdFor(entry.key);

      if (!priceId) {
        continue;
      }

      tiers.push({
        ...entry,
        checkout: this.config.canCheckOut(entry.key),
        price: toPublicPrice(await this.price(priceId)),
      });
    }

    const founding = await this.founding.availability();
    const foundingPriceId = this.config.foundingOffer().priceId;
    const alpha = this.config.alphaOffer();

    return {
      configured: this.config.configured,
      tiers,
      offers: {
        founding: {
          available: founding.available,
          appliesTo: founding.appliesTo,
          price:
            founding.available && foundingPriceId
              ? toPublicPrice(await this.price(foundingPriceId))
              : null,
        },
        alpha: {
          enabled: alpha.enabled,
          discountPercent: alpha.discountPercent,
          durationMonths: alpha.durationMonths,
        },
      },
    };
  }

  private async price(priceId: string): Promise<StripePriceSummary | undefined> {
    const cached = this.cache.get(priceId);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.price;
    }

    try {
      const price = await this.gateway.retrievePrice(priceId);
      this.cache.set(priceId, { expiresAt: Date.now() + PRICE_CACHE_MS, price });
      return price;
    } catch (error) {
      // A pricing surface degrades to "amount unavailable" rather than failing
      // the page; the stale entry, if any, is better than nothing.
      this.logger.warn(
        `Could not read Stripe price ${priceId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return cached?.price;
    }
  }
}

function toPublicPrice(price: StripePriceSummary | undefined): PublicPrice | null {
  if (!price || price.unitAmount === null) {
    return null;
  }

  return {
    amount: price.unitAmount,
    currency: price.currency,
    interval: price.interval,
  };
}
