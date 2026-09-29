import { Suspense } from "react";
import { AnalyticsView } from "@/components/analytics/analytics-view";
import { GrowthSection } from "@/components/analytics/growth-section";
import { PostsSection } from "@/components/analytics/posts-section";
import {
  AnalyticsPostsSkeleton,
  GrowthGraphSkeleton,
  PageSkeleton,
} from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { getBillingMeServer } from "@/lib/server-billing";
import { getFollowerGrowthServer } from "@/lib/server-follower-growth";
import { getInstagramPostsServer } from "@/lib/server-instagram-posts";

export default function AnalyticsPage() {
  return (
    <RetryBoundary description="We couldn't load your analytics. Please try again.">
      <Suspense fallback={<PageSkeleton />}>
        <AnalyticsView
          growthSection={
            <RetryBoundary description="We couldn't load your growth data. Please try again.">
              <Suspense fallback={<GrowthGraphSkeleton />}>
                <GrowthContent />
              </Suspense>
            </RetryBoundary>
          }
          postsSection={
            <RetryBoundary description="We couldn't load your posts. Please try again.">
              <Suspense fallback={<AnalyticsPostsSkeleton />}>
                <PostsContent />
              </Suspense>
            </RetryBoundary>
          }
        />
      </Suspense>
    </RetryBoundary>
  );
}

// Billing unreachable reads as Free's windows: it can only show less.
async function GrowthContent() {
  const [billing, growth] = await Promise.all([
    getBillingMeServer(),
    getFollowerGrowthServer(),
  ]);

  return (
    <GrowthSection
      allowedWindows={billing?.entitlements.analyticsWindowsDays ?? [7, 30]}
      growth={growth}
    />
  );
}

async function PostsContent() {
  return <PostsSection posts={await getInstagramPostsServer()} />;
}
