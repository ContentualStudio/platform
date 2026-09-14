import { Inject, Injectable, Logger } from "@nestjs/common";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import type { SqlQueryable } from "../database/queryable";
import {
  PRODUCT_ANALYTICS,
  type ProductAnalytics,
} from "../observability/product-analytics.port";
import { productEventTokens } from "../observability/product-events";
import { BillingConfigService } from "./billing-config.service";
import { BillingRepository, type ReferralCounts } from "./billing.repository";
import { STRIPE_GATEWAY, type StripeGateway } from "./stripe-gateway.port";
import { isPaidStatus } from "./subscription-state";

export interface ReferralSummary {
  readonly code: string;
  readonly link: string;
  readonly enabled: boolean;
  readonly counts: ReferralCounts;
}

export type ReferralAttachOutcome =
  | "attached"
  | "already_attributed"
  | "unknown_code"
  | "self_referral"
  | "already_paid";

export type ReferralRewardOutcome =
  | "rewarded"
  | "nothing_pending"
  | "referrer_not_paid"
  | "disabled";

const CODE_PATTERN = /^[a-z0-9]{4,32}$/;

/**
 * Referral links and the free-month reward.
 *
 * A referral is captured at signup, converted on the referred user's first
 * confirmed paid month (the webhook's transition, never a Checkout return),
 * and rewarded by applying a once-only 100% coupon to the referrer's
 * subscription. A referrer who is not paying at conversion time keeps the
 * reward banked: it is applied the next time their subscription is paid and
 * carries no discount, one reward per invoice.
 */
@Injectable()
export class ReferralService {
  private readonly logger = new Logger(ReferralService.name);

  constructor(
    private readonly config: BillingConfigService,
    private readonly repository: BillingRepository,
    @Inject(STRIPE_GATEWAY) private readonly gateway: StripeGateway,
    @Inject(PRODUCT_ANALYTICS) private readonly analytics: ProductAnalytics,
  ) {}

  async summaryFor(user: AuthenticatedUser): Promise<ReferralSummary> {
    const account = await this.repository.ensureAccount(user.id);
    const offer = this.config.referralOffer();

    return {
      code: account.referralCode,
      link: `${offer.linkBase}/${account.referralCode}`,
      enabled: offer.enabled,
      counts: await this.repository.referralCounts(user.id),
    };
  }

  /**
   * Attributes the signed-in user to the referrer behind `code`.
   *
   * Idempotent and fail-soft: every refusal is an answer, not an error, because
   * the caller is a page load that must render either way. A user who already
   * paid cannot be attributed after the fact — the reward is for bringing in
   * a new paying member, and the first paid transition is what triggers it.
   */
  async attach(
    user: AuthenticatedUser,
    rawCode: string,
  ): Promise<{ outcome: ReferralAttachOutcome }> {
    const code = rawCode.trim().toLowerCase();

    if (!CODE_PATTERN.test(code)) {
      return { outcome: "unknown_code" };
    }

    const referrer = await this.repository.findAccountByReferralCode(code);

    if (!referrer) {
      return { outcome: "unknown_code" };
    }

    if (referrer.userId === user.id) {
      return { outcome: "self_referral" };
    }

    const own = await this.repository.ensureAccount(user.id);

    if (own.firstPaidAt) {
      return { outcome: "already_paid" };
    }

    const inserted = await this.repository.insertReferral({
      referrerUserId: referrer.userId,
      referredUserId: user.id,
      referralCode: code,
    });

    if (!inserted) {
      return { outcome: "already_attributed" };
    }

    this.analytics.capture({
      identity: { userId: user.id },
      event: productEventTokens.referralAttached,
      properties: { referrerUserId: referrer.userId },
    });

    return { outcome: "attached" };
  }

  /**
   * Records the referred user's conversion inside the webhook transaction.
   * Returns the referrer to reward, once — a re-delivered event finds the
   * record already converted and returns nothing.
   */
  async recordConversionInTransaction(
    queryable: SqlQueryable,
    input: { referredUserId: string; stripeEventId: string; at: Date },
  ): Promise<string | undefined> {
    return this.repository.markReferralConverted(
      input.referredUserId,
      input.stripeEventId,
      input.at,
      queryable,
    );
  }

  /**
   * Applies the referrer's oldest pending reward, if they are paying.
   *
   * Runs after the webhook transaction commits, because it calls Stripe: a
   * failed coupon application leaves the referral `converted` and this is
   * simply called again on the referrer's next paid invoice.
   */
  async applyPendingReward(
    referrerUserId: string,
  ): Promise<{ outcome: ReferralRewardOutcome }> {
    const offer = this.config.referralOffer();

    if (!offer.enabled || !offer.stripeCouponId) {
      return { outcome: "disabled" };
    }

    const pending = await this.repository.nextUnrewardedReferral(referrerUserId);

    if (!pending) {
      return { outcome: "nothing_pending" };
    }

    const subscription = await this.repository.findSubscription(referrerUserId);

    if (!subscription || !isPaidStatus(subscription.status)) {
      return { outcome: "referrer_not_paid" };
    }

    const reference = `${subscription.stripeSubscriptionId}:${offer.stripeCouponId}`;

    // The row advances only after Stripe accepted the coupon; if the update
    // then loses a race to another worker, the coupon was applied once by
    // that worker and this one applied it a second time — Stripe replaces a
    // subscription's discount rather than stacking it, so that is harmless.
    await this.gateway.applyCouponToSubscription(
      subscription.stripeSubscriptionId,
      offer.stripeCouponId,
    );

    const marked = await this.repository.markReferralRewarded(
      pending.id,
      reference,
      new Date(),
    );

    if (!marked) {
      this.logger.warn(
        `Referral ${pending.id} was rewarded concurrently; coupon re-applied to ${subscription.stripeSubscriptionId}.`,
      );
    }

    return { outcome: "rewarded" };
  }
}
