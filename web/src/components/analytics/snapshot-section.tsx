import { Clock, Eye, ThumbsUp, Users, type LucideIcon } from "lucide-react";
import { Fragment } from "react";
import { GatedOverlay } from "@/components/analytics/gated-overlay";
import { KpiCard } from "@/components/analytics/kpi-card";
import {
  PLAN_ENTITLEMENTS,
  snapshotKpis,
  type Plan,
  type SnapshotData,
  type SnapshotKpiId,
} from "@/components/analytics/data";

const KPI_ICONS: Record<
  SnapshotKpiId,
  { icon: LucideIcon; iconClassName: string }
> = {
  impressions: { icon: Eye, iconClassName: "text-accent" },
  profileVisits: { icon: Clock, iconClassName: "text-tint-red" },
  engagementRate: { icon: ThumbsUp, iconClassName: "text-tint-blue" },
  followers: { icon: Users, iconClassName: "text-success" },
};

/** Four compact KPI tiles. Extra metrics stay gated on Free. */
export function SnapshotCards({
  snapshot,
  plan,
  onUpgrade,
}: {
  snapshot: SnapshotData;
  plan: Plan;
  onUpgrade: () => void;
}) {
  const canSeeMetrics = PLAN_ENTITLEMENTS[plan].summaryMetrics;

  return (
    <div className="mb-4 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {snapshotKpis(snapshot).map((kpi) => {
        const glyph = KPI_ICONS[kpi.id];
        const card = (
          <KpiCard
            changePercent={kpi.changePercent}
            icon={glyph.icon}
            iconClassName={glyph.iconClassName}
            title={kpi.title}
            value={kpi.value}
          />
        );

        if (kpi.gated && !canSeeMetrics) {
          return (
            <GatedOverlay
              key={kpi.id}
              label="Upgrade for full metrics"
              onUpgrade={onUpgrade}
            >
              {card}
            </GatedOverlay>
          );
        }

        return <Fragment key={kpi.id}>{card}</Fragment>;
      })}
    </div>
  );
}
