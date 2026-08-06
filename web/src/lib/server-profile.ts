import { cache } from "react";
import { cookies } from "next/headers";
import { serverApiBaseUrl } from "@/lib/api-client";
import {
  profileResponseSchema,
  type ProfileResponse,
} from "@/schemas/onboarding.schema";

// Wrapped in React's cache() so the layout and the page it renders both
// resolve to the same in-flight request instead of hitting the api twice
// per navigation.
export const getProfileServer = cache(
  async (): Promise<ProfileResponse | null> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(`${serverApiBaseUrl}/profile/me`, {
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json();
    return profileResponseSchema.parse(payload);
  },
);
