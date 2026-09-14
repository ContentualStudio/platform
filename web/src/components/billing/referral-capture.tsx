"use client";

import * as React from "react";
import { attachReferral } from "@/services/billing.service";

const REFERRAL_COOKIE = "contentual_ref";

function readReferralCookie(): string | null {
  const match = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${REFERRAL_COOKIE}=`));

  return match ? decodeURIComponent(match.slice(REFERRAL_COOKIE.length + 1)) : null;
}

function clearReferralCookie() {
  document.cookie = `${REFERRAL_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`;
}

/**
 * Attributes a referral code left by `/r/<code>` to the signed-in account.
 *
 * Renders nothing and runs once per page load that finds the cookie. The api
 * call is idempotent — a second attempt for the same user is a no-op — and
 * the cookie is cleared whether or not the attribution was accepted, so a
 * refused code (unknown, self-referral) does not retry forever.
 */
export function ReferralCapture() {
  React.useEffect(() => {
    const code = readReferralCookie();

    if (!code) {
      return;
    }

    let cancelled = false;

    void attachReferral(code)
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          clearReferralCookie();
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
