import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
// The package is `module.exports = Stripe` with an `export =` declaration.
// Without esModuleInterop a default import compiles to `.default`, which is
// undefined at runtime, and a namespace import cannot name a class. The
// import-equals form is the one that is correct under CommonJS emit.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import Stripe = require("stripe");
import type {
  CreateCheckoutSessionInput,
  CreateCustomerInput,
  CreatePortalSessionInput,
  StripeGateway,
  StripePriceSummary,
  StripeWebhookEvent,
} from "./stripe-gateway.port";
import {
  normalizeStripeSubscription,
  type StripeSubscriptionSnapshot,
} from "./subscription-state";

const PRICE_INTERVALS = ["day", "week", "month", "year"] as const;

function interval(value: unknown): StripePriceSummary["interval"] {
  return (PRICE_INTERVALS as readonly string[]).includes(String(value))
    ? (value as StripePriceSummary["interval"])
    : null;
}

/**
 * The real Stripe adapter. The only file that imports the SDK.
 *
 * Constructed lazily from the configured secret so the module can always
 * instantiate it; the factory in BillingModule decides whether this or the
 * stub is what the rest of Billing talks to.
 */
@Injectable()
export class StripeSdkGateway implements StripeGateway {
  private client: Stripe | undefined;

  constructor(private readonly config: ConfigService) {}

  get configured(): boolean {
    return this.config.get<boolean>("billing.configured") ?? false;
  }

  private get stripe(): Stripe {
    if (!this.client) {
      const secretKey = this.config.get<string>("billing.secretKey");

      if (!secretKey) {
        throw new Error("STRIPE_SECRET_KEY is not configured.");
      }

      this.client = new Stripe(secretKey, {
        appInfo: { name: "Contentual", url: "https://contentual.ai" },
      });
    }

    return this.client;
  }

  async retrievePrice(priceId: string): Promise<StripePriceSummary | undefined> {
    const price = await this.stripe.prices.retrieve(priceId, {
      expand: ["product"],
    });
    const product = price.product;

    return {
      id: price.id,
      unitAmount: price.unit_amount ?? null,
      currency: price.currency,
      interval: interval(price.recurring?.interval),
      productName:
        product && typeof product === "object" && "name" in product
          ? product.name
          : null,
      active: price.active,
    };
  }

  async createCustomer(input: CreateCustomerInput): Promise<{ id: string }> {
    const customer = await this.stripe.customers.create({
      email: input.email,
      name: input.name,
      metadata: { userId: input.userId },
    });

    return { id: customer.id };
  }

  async createCheckoutSession(
    input: CreateCheckoutSessionInput,
  ): Promise<{ id: string; url: string }> {
    const session = await this.stripe.checkout.sessions.create({
      mode: "subscription",
      customer: input.customerId,
      client_reference_id: input.userId,
      line_items: [{ price: input.priceId, quantity: 1 }],
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: { ...input.metadata, userId: input.userId },
      subscription_data: {
        metadata: { ...input.metadata, userId: input.userId },
      },
      ...(input.couponId ? { discounts: [{ coupon: input.couponId }] } : {}),
    });

    if (!session.url) {
      throw new Error("Stripe Checkout returned a session without a url.");
    }

    return { id: session.id, url: session.url };
  }

  async createPortalSession(
    input: CreatePortalSessionInput,
  ): Promise<{ url: string }> {
    const session = await this.stripe.billingPortal.sessions.create({
      customer: input.customerId,
      return_url: input.returnUrl,
      ...(input.configurationId
        ? { configuration: input.configurationId }
        : {}),
    });

    return { url: session.url };
  }

  async applyCouponToSubscription(
    subscriptionId: string,
    couponId: string,
  ): Promise<void> {
    await this.stripe.subscriptions.update(subscriptionId, {
      discounts: [{ coupon: couponId }],
    });
  }

  async retrieveSubscription(
    subscriptionId: string,
  ): Promise<StripeSubscriptionSnapshot | undefined> {
    const subscription = await this.stripe.subscriptions.retrieve(subscriptionId);

    return normalizeStripeSubscription(subscription);
  }

  async listCustomerSubscriptions(
    customerId: string,
  ): Promise<StripeSubscriptionSnapshot[]> {
    const page = await this.stripe.subscriptions.list({
      customer: customerId,
      status: "all",
      limit: 20,
    });

    return page.data
      .map(normalizeStripeSubscription)
      .filter(
        (snapshot): snapshot is StripeSubscriptionSnapshot =>
          snapshot !== undefined,
      );
  }

  constructWebhookEvent(
    rawBody: Buffer,
    signature: string,
    secret: string,
  ): StripeWebhookEvent {
    const event = this.stripe.webhooks.constructEvent(rawBody, signature, secret);

    return {
      id: event.id,
      type: event.type,
      created: event.created,
      livemode: event.livemode,
      object: event.data.object,
    };
  }
}
