import { Inject, Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import {
  PRODUCT_ANALYTICS,
  type ProductAnalytics,
} from "../observability/product-analytics.port";
import { productEventTokens } from "../observability/product-events";
import { BillingConfigService } from "./billing-config.service";
import { BillingRepository } from "./billing.repository";
import {
  billingUnavailableError,
  subscriptionActiveError,
  tierNotPurchasableError,
} from "./billing.errors";
import { type PaidTierKey } from "./billing-tiers";
import { EntitlementService } from "./entitlement.service";
import { FoundingService } from "./founding.service";
import { STRIPE_GATEWAY, type StripeGateway } from "./stripe-gateway.port";

export interface CheckoutOffers {
  readonly founding: {
    readonly available: boolean;
    readonly appliesTo: string;
    readonly cohortCap: number;
    readonly claimed: number;
  };
  readonly alpha: {
    readonly enabled: boolean;
    readonly discountPercent: number;
    readonly durationMonths: number;
  };
}

/**
 * Starts a Stripe Checkout for a paid tier.
 *
 * Checkout only starts the subscription; nothing here grants access. The
 * subscription state — and with it every entitlement — is written by the
 * webhook when Stripe confirms the payment, which is why the return url
 * lands on a "confirming" state rather than an unlocked one.
 */
@Injectable()
export class CheckoutService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly config: BillingConfigService,
    private readonly repository: BillingRepository,
    private readonly entitlements: EntitlementService,
    private readonly founding: FoundingService,
    @Inject(STRIPE_GATEWAY) private readonly gateway: StripeGateway,
    @Inject(PRODUCT_ANALYTICS) private readonly analytics: ProductAnalytics,
  ) {}

  async offers(): Promise<CheckoutOffers> {
    const [founding, alpha] = await Promise.all([
      this.founding.availability(),
      Promise.resolve(this.config.alphaOffer()),
    ]);

    return {
      founding: {
        available: founding.available,
        appliesTo: founding.appliesTo,
        cohortCap: founding.cohortCap,
        claimed: founding.claimed,
      },
      alpha: {
        enabled: alpha.enabled,
        discountPercent: alpha.discountPercent,
        durationMonths: alpha.durationMonths,
      },
    };
  }

  async start(
    user: AuthenticatedUser,
    tierKey: PaidTierKey,
  ): Promise<{ url: string }> {
    if (!this.gateway.configured) {
      throw billingUnavailableError();
    }

    const normalPriceId = this.config.priceIdFor(tierKey);

    if (!this.config.canCheckOut(tierKey) || !normalPriceId) {
      throw tierNotPurchasableError();
    }

    const current = await this.entitlements.resolve(user.id);

    // A second subscription for a paying user is a double charge, not an
    // upgrade. Plan changes go through the portal, which Stripe prorates.
    if (current.paid) {
      throw subscriptionActiveError();
    }

    const customerId = await this.ensureCustomer(user);

    // Founding wins over alpha: the two never stack. The founding lock is a
    // different price; the alpha discount is a coupon on the normal price.
    const founding = await this.founding.availability();
    const foundingApplies =
      founding.available &&
      founding.appliesTo === tierKey &&
      Boolean(this.config.foundingOffer().priceId);
    const priceId = foundingApplies
      ? (this.config.foundingOffer().priceId as string)
      : normalPriceId;
    const alpha = this.config.alphaOffer();
    const couponId =
      !foundingApplies && alpha.enabled ? alpha.stripeDiscountId : undefined;

    const returnUrl = `${this.config.webOrigin}${this.config.returnPath}`;
    const session = await this.gateway.createCheckoutSession({
      customerId,
      priceId,
      userId: user.id,
      successUrl: `${returnUrl}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${returnUrl}?checkout=cancelled`,
      couponId,
      metadata: {
        tier: tierKey,
        founding: foundingApplies ? "true" : "false",
        alpha: couponId ? "true" : "false",
      },
    });

    this.analytics.capture({
      identity: { userId: user.id },
      event: productEventTokens.checkoutStarted,
      properties: {
        tier: tierKey,
        founding: foundingApplies,
        alpha: Boolean(couponId),
      },
    });

    return { url: session.url };
  }

  /**
   * The user's Stripe customer, created on first purchase and reused after.
   *
   * The account row is locked while the customer is created so two concurrent
   * checkouts cannot mint two customers for one user — a duplicate customer
   * is exactly the kind of thing the webhook can no longer attribute.
   */
  private async ensureCustomer(user: AuthenticatedUser): Promise<string> {
    await this.repository.ensureAccount(user.id);

    return this.dataSource.transaction(async (manager) => {
      const account = await this.repository.findAccountForUpdate(user.id, manager);

      if (account?.stripeCustomerId) {
        return account.stripeCustomerId;
      }

      const customer = await this.gateway.createCustomer({
        userId: user.id,
        email: user.email,
        name: user.name,
      });

      await this.repository.setStripeCustomerId(user.id, customer.id, manager);

      return customer.id;
    });
  }
}
