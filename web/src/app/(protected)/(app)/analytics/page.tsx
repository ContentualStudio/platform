import { Suspense } from "react";
import { AnalyticsView } from "@/components/analytics/analytics-view";
import { PageSkeleton } from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { getBillingMeServer } from "@/lib/server-billing";

export default function AnalyticsPage() {
  return (
    <RetryBoundary description="We couldn't load your analytics. Please try again.">
      <Suspense fallback={<PageSkeleton />}>
        <AnalyticsContent />
      </Suspense>
    </RetryBoundary>
  );
}

// Billing unreachable reads as Free's windows: it can only show less.
async function AnalyticsContent() {
  const billing = await getBillingMeServer();

  return <AnalyticsView allowedWindows={billing?.entitlements.analyticsWindowsDays ?? [7, 30]} />;
}
