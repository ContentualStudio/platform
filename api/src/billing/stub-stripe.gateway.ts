import { Injectable } from "@nestjs/common";
import { billingUnavailableError } from "./billing.errors";
import type {
  CreateCheckoutSessionInput,
  CreateCustomerInput,
  CreatePortalSessionInput,
  StripeGateway,
  StripePriceSummary,
  StripeWebhookEvent,
} from "./stripe-gateway.port";
import type { StripeSubscriptionSnapshot } from "./subscription-state";

/**
 * The gateway that binds when Stripe is not provisioned.
 *
 * Reads answer empty, so a pricing surface renders tiers with no live amount
 * rather than crashing; every mutation refuses with the same 503 the
 * controller would otherwise have to remember to check for. Nothing here
 * pretends a purchase happened — a stub that "succeeded" would let a test or
 * a dev environment grant entitlement that no webhook ever confirmed.
 */
@Injectable()
export class StubStripeGateway implements StripeGateway {
  readonly configured = false;

  async retrievePrice(_priceId: string): Promise<StripePriceSummary | undefined> {
    return undefined;
  }

  async createCustomer(_input: CreateCustomerInput): Promise<{ id: string }> {
    throw billingUnavailableError();
  }

  async createCheckoutSession(
    _input: CreateCheckoutSessionInput,
  ): Promise<{ id: string; url: string }> {
    throw billingUnavailableError();
  }

  async createPortalSession(
    _input: CreatePortalSessionInput,
  ): Promise<{ url: string }> {
    throw billingUnavailableError();
  }

  async applyCouponToSubscription(
    _subscriptionId: string,
    _couponId: string,
  ): Promise<void> {
    throw billingUnavailableError();
  }

  async retrieveSubscription(
    _subscriptionId: string,
  ): Promise<StripeSubscriptionSnapshot | undefined> {
    return undefined;
  }

  async listCustomerSubscriptions(
    _customerId: string,
  ): Promise<StripeSubscriptionSnapshot[]> {
    return [];
  }

  constructWebhookEvent(
    _rawBody: Buffer,
    _signature: string,
    _secret: string,
  ): StripeWebhookEvent {
    throw billingUnavailableError();
  }
}
