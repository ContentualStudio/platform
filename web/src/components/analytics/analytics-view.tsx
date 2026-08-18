"use client";

import { AlertCircle } from "lucide-react";
import { AnalyticsMessage } from "@/components/analytics/analytics-message";
import { ConnectInstagramCard } from "@/components/analytics/connect-instagram-card";
import { GrowthSection } from "@/components/analytics/growth-section";
import { PlanComparison } from "@/components/analytics/plan-comparison";
import { PostsSection } from "@/components/analytics/posts-section";
import { SnapshotCards } from "@/components/analytics/snapshot-section";
import { useAnalytics } from "@/components/analytics/use-analytics";

function SnapshotSkeleton() {
  return (
    <div aria-hidden className="mb-4 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
      <div className="h-40 animate-pulse rounded-2xl bg-foreground/5" />
      <div className="h-40 animate-pulse rounded-2xl bg-foreground/5" />
      <div className="h-40 animate-pulse rounded-2xl bg-foreground/5" />
      <div className="h-40 animate-pulse rounded-2xl bg-foreground/5" />
    </div>
  );
}

export function AnalyticsView() {
  const { status, data, plan, connect, retry, upgrade } = useAnalytics();

  const connected = status === "ready";
  const connecting = status === "connecting";

  return (
    <div className="w-full">
      <section className="mb-4">
        {status === "disconnected" || status === "connecting" ? (
          <ConnectInstagramCard connecting={connecting} onConnect={connect} />
        ) : status === "loading" ? (
          <SnapshotSkeleton />
        ) : status === "error" ? (
          <AnalyticsMessage
            description="We couldn't load your analytics. Please try again."
            icon={AlertCircle}
            role="alert"
            title="Something went wrong"
            action={
              <button
                className="rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                onClick={retry}
                type="button"
              >
                Try again
              </button>
            }
          />
        ) : data ? (
          <SnapshotCards
            onUpgrade={upgrade}
            plan={plan}
            snapshot={data.snapshot}
          />
        ) : null}
      </section>

      <GrowthSection
        connected={connected}
        connecting={connecting}
        error={status === "error"}
        growth={data?.growth ?? null}
        loading={status === "loading"}
        onConnect={connect}
        onRetry={retry}
        onUpgrade={upgrade}
        plan={plan}
      />

      {connected && data ? (
        <PostsSection onUpgrade={upgrade} plan={plan} posts={data.recentPosts} />
      ) : null}

      <PlanComparison onUpgrade={upgrade} plan={plan} />
    </div>
  );
}
