// The snapshot tiles and the posts lists still read a fixture. The growth graph
// is real — the page reads it on the server (lib/server-follower-growth.ts). The
// posts endpoints and plan-gated tiers belong to Analytics UI tickets that are
// not built yet.
//
// The dashboard snapshot widget is already real — see
// services/analytics-snapshot.service.ts — and connecting is real too, which is
// why `connectInstagram` has moved out of this file: there is one connect
// surface now, and it is /platforms.

import { ANALYTICS_FIXTURE, type AnalyticsData } from "@/components/analytics/data";

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Reviewers can force the recoverable-error path with
// localStorage.setItem("analytics-force-error", "1").
function shouldForceError() {
  if (typeof window === "undefined") {
    return false;
  }
  return window.localStorage.getItem("analytics-force-error") === "1";
}

export async function fetchAnalytics(): Promise<AnalyticsData> {
  await delay(700);
  if (shouldForceError()) {
    throw new Error("Could not load analytics");
  }
  return ANALYTICS_FIXTURE;
}
