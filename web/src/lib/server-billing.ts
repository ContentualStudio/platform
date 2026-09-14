import { cache } from "react";
import { serverApiBaseUrl, serverApiGet } from "@/lib/api-client";
import {
  billingCatalogueSchema,
  billingMeSchema,
  type BillingCatalogue,
  type BillingMe,
} from "@/schemas/billing.schema";

// Wrapped in React's cache() so the settings frame, the account section and
// the analytics page share one request per navigation.
export const getBillingMeServer = cache(
  async (): Promise<BillingMe | null> => serverApiGet("/billing/me", billingMeSchema),
);

/**
 * The public pricing table. No cookie: the landing page reads it before
 * sign-in, and the api serves it without a session.
 */
export const getBillingCatalogueServer = cache(
  async (): Promise<BillingCatalogue | null> => {
    try {
      const response = await fetch(`${serverApiBaseUrl}/billing/tiers`, {
        cache: "no-store",
      });

      if (!response.ok) {
        return null;
      }

      const parsed = billingCatalogueSchema.safeParse(await response.json());

      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  },
);
