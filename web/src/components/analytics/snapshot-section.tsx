import { FollowersCard } from "@/components/analytics/followers-card";
import { GatedOverlay } from "@/components/analytics/gated-overlay";
import { MetricsCard } from "@/components/analytics/metrics-card";
import {
  PLAN_ENTITLEMENTS,
  type Plan,
  type SnapshotData,
} from "@/components/analytics/data";

/** The two snapshot cards. Section heading is owned by the view. */
export function SnapshotCards({
  snapshot,
  plan,
  onViewAnalytics,
  onUpgrade,
}: {
  snapshot: SnapshotData;
  plan: Plan;
  onViewAnalytics: () => void;
  onUpgrade: () => void;
}) {
  const canSeeMetrics = PLAN_ENTITLEMENTS[plan].summaryMetrics;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <FollowersCard onViewAnalytics={onViewAnalytics} snapshot={snapshot} />
      {canSeeMetrics ? (
        <MetricsCard snapshot={snapshot} />
      ) : (
        <GatedOverlay label="Upgrade for full metrics" onUpgrade={onUpgrade}>
          <MetricsCard snapshot={snapshot} />
        </GatedOverlay>
      )}
    </div>
  );
}
