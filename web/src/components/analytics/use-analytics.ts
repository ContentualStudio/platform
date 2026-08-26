"use client";

import * as React from "react";
import { fetchAnalytics } from "@/components/analytics/analytics-service";
import type { AnalyticsData, Plan } from "@/components/analytics/data";

export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "loading"
  | "ready"
  | "error";

export interface AnalyticsState {
  status: ConnectionStatus;
  data: AnalyticsData | null;
  plan: Plan;
  connect: () => void;
  retry: () => void;
  upgrade: () => void;
}

/**
 * Owns the analytics view's loading state.
 *
 * Connecting is no longer part of it: there is one real connect surface now
 * (/platforms), and a second in-page connect that only pretended would be a
 * worse answer than a link to the real one. `connect` therefore navigates.
 *
 * The data itself is still a fixture — see analytics-service.ts for why.
 */
export function useAnalytics(initialPlan: Plan = "free"): AnalyticsState {
  const [status, setStatus] = React.useState<ConnectionStatus>("disconnected");
  const [data, setData] = React.useState<AnalyticsData | null>(null);
  const [plan, setPlan] = React.useState<Plan>(initialPlan);

  const load = React.useCallback(async () => {
    setStatus("loading");
    try {
      const result = await fetchAnalytics();
      setData(result);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  const connect = React.useCallback(() => {
    setStatus("connecting");
    window.location.assign("/platforms");
  }, []);

  const retry = React.useCallback(() => {
    void load();
  }, [load]);

  // Simulates a successful upgrade + checkout returning the user to Analytics.
  const upgrade = React.useCallback(() => {
    setPlan("creator");
  }, []);

  return {
    status,
    data,
    plan,
    connect,
    retry,
    upgrade,
  };
}
