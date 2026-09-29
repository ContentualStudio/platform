import { cache } from "react";
import { serverApiGet } from "@/lib/api-client";
import {
  followerGrowthResponseSchema,
  type FollowerGrowthResponse,
} from "@/lib/follower-growth";

/**
 * The growth graph's history. Throws on a failed read so the section's own
 * RetryBoundary catches it and the rest of the page still renders.
 */
export const getFollowerGrowthServer = cache(
  async (): Promise<FollowerGrowthResponse> => {
    const growth = await serverApiGet(
      "/instagram/analytics/growth",
      followerGrowthResponseSchema,
    );

    if (!growth) {
      throw new Error("We couldn't load your growth data. Please try again.");
    }

    return growth;
  },
);
