// Mock async data source standing in for the real Instagram analytics API.
// Swap these functions for real fetch calls; the shapes already match.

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

export async function connectInstagram(): Promise<void> {
  await delay(900);
  if (shouldForceError()) {
    throw new Error("Instagram connection failed");
  }
}

export async function fetchAnalytics(): Promise<AnalyticsData> {
  await delay(700);
  if (shouldForceError()) {
    throw new Error("Could not load analytics");
  }
  return ANALYTICS_FIXTURE;
}
