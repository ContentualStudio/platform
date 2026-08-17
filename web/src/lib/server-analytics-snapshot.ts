import { cache } from "react";
import { cookies } from "next/headers";
import {
  analyticsSnapshotResponseSchema,
  type AnalyticsSnapshotResponse,
} from "@/lib/analytics-snapshot";
import { serverApiBaseUrl } from "@/lib/api-client";

// Settings renders the linked-accounts and journey panels on the server, so the
// snapshot is read the same way as the profile rather than through the client
// service in services/analytics-snapshot.service.ts.
export const getAnalyticsSnapshotServer = cache(
  async (): Promise<AnalyticsSnapshotResponse | null> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${serverApiBaseUrl}/instagram/analytics/snapshot`,
      {
        headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return null;
    }

    return analyticsSnapshotResponseSchema.parse(await response.json());
  },
);
