// The snapshot tiles still read a fixture. The growth graph and the posts lists
// are real — the page reads them on the server (lib/server-follower-growth.ts,
// lib/server-instagram-posts.ts). Plan-gated tiers belong to an Analytics UI
// ticket that is not built yet.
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
