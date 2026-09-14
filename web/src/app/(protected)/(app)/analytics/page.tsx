import { Suspense } from "react";
import { AnalyticsView } from "@/components/analytics/analytics-view";
import { planFromTier } from "@/components/analytics/data";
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

// The plan is the only request-time input: it decides which growth windows
// open and which sit behind the upgrade overlay. Billing being unreachable
// reads as Free, which can only ever show less, never more.
async function AnalyticsContent() {
  const billing = await getBillingMeServer();

  return <AnalyticsView plan={planFromTier(billing?.entitlements.tier)} />;
}
