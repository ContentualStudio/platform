"use client";

import * as React from "react";
import { fetchAnalytics } from "@/components/analytics/analytics-service";
import type { AnalyticsData } from "@/components/analytics/data";

export type ConnectionStatus =
  | "disconnected"
  | "loading"
  | "ready"
  | "error";

export interface AnalyticsState {
  status: ConnectionStatus;
  data: AnalyticsData | null;
  retry: () => void;
}

/**
 * Owns the analytics view's loading state.
 *
 * Connecting is not part of it: there is one real connect surface
 * (/platforms), and the connect card links there.
 *
 * The data itself is still a fixture — see analytics-service.ts for why.
 */
export function useAnalytics(): AnalyticsState {
  const [status, setStatus] = React.useState<ConnectionStatus>("disconnected");
  const [data, setData] = React.useState<AnalyticsData | null>(null);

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

  const retry = React.useCallback(() => {
    void load();
  }, [load]);

  return {
    status,
    data,
    retry,
  };
}
