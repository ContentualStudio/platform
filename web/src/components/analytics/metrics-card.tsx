import {
  formatCompact,
  formatCount,
  formatPercent,
  type SnapshotData,
} from "@/components/analytics/data";

export function MetricsCard({ snapshot }: { snapshot: SnapshotData }) {
  const metrics = [
    { value: formatPercent(snapshot.engagementRate), label: "Engagement rate" },
    { value: formatCompact(snapshot.impressions), label: "Total impressions" },
    { value: formatCount(snapshot.profileVisits), label: "Profile visits" },
  ];

  return (
    <div className="flex flex-col justify-center gap-6 rounded-[36px] bg-surface p-8">
      {metrics.map((metric) => (
        <div key={metric.label}>
          <p className="text-[32px] font-extrabold leading-none text-foreground">
            {metric.value}
          </p>
          <p className="mt-1 text-sm text-muted">{metric.label}</p>
        </div>
      ))}
    </div>
  );
}
