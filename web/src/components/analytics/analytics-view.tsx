"use client";

import { AlertCircle } from "lucide-react";
import { AnalyticsMessage } from "@/components/analytics/analytics-message";
import { ConnectInstagramCard } from "@/components/analytics/connect-instagram-card";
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

export function AnalyticsView({
  growthSection,
  postsSection,
}: {
  /** The growth graph and posts lists, each read and streamed by the page. */
  growthSection: React.ReactNode;
  postsSection: React.ReactNode;
}) {
  const { status, data, retry } = useAnalytics();

  return (
    <div className="w-full">
      <section className="mb-4">
        {status === "disconnected" ? (
          <ConnectInstagramCard />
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
          <SnapshotCards snapshot={data.snapshot} />
        ) : null}
      </section>

      {growthSection}

      {postsSection}
    </div>
  );
}
