"use client";

import { useState } from "react";
import { AlertCircle, LineChart as LineChartIcon } from "lucide-react";
import { AnalyticsMessage } from "@/components/analytics/analytics-message";
import { ConnectInstagramCard } from "@/components/analytics/connect-instagram-card";
import { GatedOverlay } from "@/components/analytics/gated-overlay";
import { GrowthChart } from "@/components/analytics/growth-chart";
import { StatDelta } from "@/components/analytics/stat-delta";
import { WindowSelector } from "@/components/analytics/window-selector";
import { cn } from "@/lib/utils";
import {
  defaultWindowForPlan,
  growthSummaryLabel,
  PLAN_ENTITLEMENTS,
  type GrowthPoint,
  type GrowthWindow,
  type Plan,
} from "@/components/analytics/data";

const MIN_POINTS = 3;

interface GrowthSectionProps {
  plan: Plan;
  growth: Record<GrowthWindow, GrowthPoint[]> | null;
  connected: boolean;
  loading: boolean;
  error: boolean;
  onConnect: () => void;
  connecting: boolean;
  onRetry: () => void;
  onUpgrade: () => void;
}

function GrowthShell({ children }: { children: React.ReactNode }) {
  return <div className="mb-16 rounded-3xl bg-surface p-7">{children}</div>;
}

export function GrowthSection({
  plan,
  growth,
  connected,
  loading,
  error,
  onConnect,
  connecting,
  onRetry,
  onUpgrade,
}: GrowthSectionProps) {
  const [selectedWindow, setSelectedWindow] = useState<GrowthWindow>(() =>
    defaultWindowForPlan(plan),
  );

  // A window outside the plan can still be selected: the design shows the
  // gated result obscured with the upgrade explanation over it, rather than
  // refusing the click. The api withholds the gated data server-side, so
  // what sits under the blur is never the real history.
  const allowedWindows = PLAN_ENTITLEMENTS[plan].windows;
  const windowSize = selectedWindow;
  const gated = !allowedWindows.includes(windowSize);

  const points = growth?.[windowSize] ?? [];
  const first = points[0]?.value ?? 0;
  const last = points[points.length - 1]?.value ?? 0;
  const change = last - first;
  const percent = first ? (change / first) * 100 : 0;
  const summaryLabel = growthSummaryLabel(change, percent, windowSize);

  return (
    <section aria-labelledby="growth-heading">
      {!connected ? (
        <ConnectInstagramCard
          connecting={connecting}
          description="Connect your Instagram to start tracking follower growth over time."
          onConnect={onConnect}
          title="No growth data yet"
        />
      ) : error ? (
        <AnalyticsMessage
          description="We couldn't load your growth data. Please try again."
          icon={AlertCircle}
          role="alert"
          title="Something went wrong"
          action={
            <button
              className="rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              onClick={onRetry}
              type="button"
            >
              Try again
            </button>
          }
        />
      ) : (
        <GrowthShell>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h3
                className="text-lg font-semibold tracking-tight text-foreground"
                id="growth-heading"
              >
                Growth Graph
              </h3>
              {loading ? (
                <span className="text-sm text-muted">Loading…</span>
              ) : gated ? (
                <span className="text-sm text-muted">
                  {windowSize}-day history is on the Creator plan
                </span>
              ) : points.length >= MIN_POINTS ? (
                <StatDelta className="text-sm" delta={change} label={summaryLabel} />
              ) : null}
            </div>
            <WindowSelector
              onChange={setSelectedWindow}
              onUpgrade={onUpgrade}
              plan={plan}
              value={windowSize}
            />
          </div>

          {loading ? (
            <div
              aria-hidden
              className="h-65 w-full animate-pulse rounded-4xl bg-foreground/5"
            />
          ) : gated ? (
            <GatedOverlay
              label={`Unlock ${windowSize}-day analytics`}
              onUpgrade={onUpgrade}
            >
              <GrowthChart data={points} />
            </GatedOverlay>
          ) : points.length < MIN_POINTS ? (
            <div className={cn("flex flex-col items-center gap-3 py-14 text-center")}>
              <LineChartIcon aria-hidden className="size-10 text-muted opacity-40" />
              <div>
                <p className="text-base font-bold text-foreground">
                  Not enough history yet
                </p>
                <p className="text-sm text-muted-foreground">
                  We&apos;re collecting more data. Growth trends will appear as
                  more follower history becomes available.
                </p>
              </div>
            </div>
          ) : (
            <GrowthChart data={points} />
          )}
        </GrowthShell>
      )}
    </section>
  );
}
