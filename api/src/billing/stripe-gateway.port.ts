import type { StripeSubscriptionSnapshot } from "./subscription-state";

/**
 * Everything Billing asks of Stripe, as a port.
 *
 * Services depend on this and never on the SDK: the SDK adapter is one
 * implementation, the stub that binds when no key is configured is another,
 * and the fakes the unit tests build are a third. Stripe objects never cross
 * this boundary raw — the adapter normalises what Billing reads and drops the
 * rest, so an SDK upgrade is contained to one file.
 */

export interface StripePriceSummary {
  readonly id: string;
  /** Minor units (cents). Null for a metered or tiered price. */
  readonly unitAmount: number | null;
  readonly currency: string;
  readonly interval: "day" | "week" | "month" | "year" | null;
  readonly productName: string | null;
  readonly active: boolean;
}

export interface CreateCustomerInput {
  readonly userId: string;
  readonly email: string;
  readonly name: string;
}

export interface CreateCheckoutSessionInput {
  readonly customerId: string;
  readonly priceId: string;
  /** Carried on the session and the subscription so the webhook can attribute both. */
  readonly userId: string;
  readonly successUrl: string;
  readonly cancelUrl: string;
  /** A Stripe coupon id to apply to the session, if an offer is on. */
  readonly couponId?: string;
  readonly metadata: Readonly<Record<string, string>>;
}

export interface CreatePortalSessionInput {
  readonly customerId: string;
  readonly returnUrl: string;
  readonly configurationId?: string;
}

/** A verified webhook event, reduced to what the handler routes on. */
export interface StripeWebhookEvent {
  readonly id: string;
  readonly type: string;
  /** Unix seconds. The out-of-order guard compares these. */
  readonly created: number;
  readonly livemode: boolean;
  readonly object: unknown;
}

export interface StripeGateway {
  /** False binds the stub: every mutation refuses, every read is empty. */
  readonly configured: boolean;
  retrievePrice(priceId: string): Promise<StripePriceSummary | undefined>;
  createCustomer(input: CreateCustomerInput): Promise<{ id: string }>;
  createCheckoutSession(
    input: CreateCheckoutSessionInput,
  ): Promise<{ id: string; url: string }>;
  createPortalSession(input: CreatePortalSessionInput): Promise<{ url: string }>;
  applyCouponToSubscription(
    subscriptionId: string,
    couponId: string,
  ): Promise<void>;
  retrieveSubscription(
    subscriptionId: string,
  ): Promise<StripeSubscriptionSnapshot | undefined>;
  listCustomerSubscriptions(
    customerId: string,
  ): Promise<StripeSubscriptionSnapshot[]>;
  /** Verifies the signature and parses the event; throws when either fails. */
  constructWebhookEvent(
    rawBody: Buffer,
    signature: string,
    secret: string,
  ): StripeWebhookEvent;
}

export const STRIPE_GATEWAY = Symbol("STRIPE_GATEWAY");
