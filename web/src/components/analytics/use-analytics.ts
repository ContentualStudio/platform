"use client";

import * as React from "react";
import {
  connectInstagram,
  fetchAnalytics,
} from "@/components/analytics/analytics-service";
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
 * Owns the connection state machine and the (mock) analytics data. Kept in a
 * hook so the view and its sections stay presentational.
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

  const connect = React.useCallback(async () => {
    setStatus("connecting");
    try {
      await connectInstagram();
      await load();
    } catch {
      setStatus("error");
    }
  }, [load]);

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
    connect: () => void connect(),
    retry,
    upgrade,
  };
}
