import { ArrowRight } from "lucide-react";
import { StatDelta } from "@/components/analytics/stat-delta";
import {
  formatCount,
  type SnapshotData,
  type Trend,
} from "@/components/analytics/data";

const DELTA_WORD: Record<Trend, string> = {
  up: "this week",
  down: "this week",
  flat: "no change this week",
};

export function FollowersCard({
  snapshot,
  onViewAnalytics,
}: {
  snapshot: SnapshotData;
  onViewAnalytics: () => void;
}) {
  const delta = snapshot.followerDeltaWeek;
  const sign = delta > 0 ? "+" : "";
  const deltaLabel =
    delta === 0
      ? DELTA_WORD.flat
      : `${sign}${formatCount(delta)} ${DELTA_WORD.up}`;

  return (
    <div className="rounded-[36px] bg-surface p-8">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
        Followers
      </p>
      <p className="mb-2 text-[56px] font-extrabold leading-none tracking-tight text-foreground">
        {formatCount(snapshot.followers)}
      </p>
      <div className="mb-6">
        <StatDelta delta={delta} label={deltaLabel} />
      </div>
      <p className="mb-6 text-[15px] text-muted">
        Connected since {snapshot.connectedSince}
      </p>
      <button
        className="inline-flex items-center gap-2 rounded-full border border-border px-7 py-3 text-[15px] font-semibold text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        onClick={onViewAnalytics}
        type="button"
      >
        View analytics
        <ArrowRight aria-hidden className="size-4" />
      </button>
    </div>
  );
}
