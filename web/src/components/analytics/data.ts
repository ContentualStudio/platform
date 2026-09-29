// Shared types and formatting for the Analytics UI, plus the placeholder data
// the snapshot tiles and posts lists still read. The growth graph is live — see
// lib/follower-growth.ts.

export type GrowthWindow = 7 | 30 | 90;

export interface GrowthPoint {
  day: string;
  value: number;
}

/** Default to 30d when permitted, else the longest permitted window. */
export function defaultWindowFor(allowed: readonly number[]): GrowthWindow {
  if (allowed.includes(30)) {
    return 30;
  }

  const longest = Math.max(...allowed);

  return longest === 7 || longest === 90 ? longest : 30;
}

export interface SnapshotData {
  followers: number;
  followerDeltaWeek: number;
  connectedSince: string;
  engagementRate: number;
  impressions: number;
  profileVisits: number;
}

export interface PostRow {
  title: string;
  views: number;
  likes: number;
  comments: number;
  date: string;
}

export interface AnalyticsData {
  snapshot: SnapshotData;
  recentPosts: PostRow[];
}

const RECENT_POSTS: PostRow[] = [
  {
    title: "Behind the scenes of today's shoot",
    views: 8421,
    likes: 1234,
    comments: 89,
    date: "Oct 7",
  },
  {
    title: "Morning routine — 5 tips that changed my workflow",
    views: 12103,
    likes: 2056,
    comments: 142,
    date: "Oct 5",
  },
  {
    title: "New reel — watch till the end",
    views: 6780,
    likes: 987,
    comments: 56,
    date: "Oct 3",
  },
  {
    title: "Q&A: Answering your top questions",
    views: 9345,
    likes: 1567,
    comments: 103,
    date: "Oct 1",
  },
  {
    title: "The gear I use for content creation",
    views: 15220,
    likes: 3102,
    comments: 198,
    date: "Sep 28",
  },
];

export const ANALYTICS_FIXTURE: AnalyticsData = {
  snapshot: {
    followers: 12847,
    followerDeltaWeek: 342,
    connectedSince: "12 Aug 2025",
    engagementRate: 4.8,
    impressions: 24300,
    profileVisits: 1892,
  },
  recentPosts: RECENT_POSTS,
};

/** Top posts are Recent ordered by views, descending. */
export function toTopPosts(posts: PostRow[]): PostRow[] {
  return [...posts].sort((a, b) => b.views - a.views);
}

// ── Number formatting ───────────────────────────────────────────────

export function formatCount(value: number): string {
  return value.toLocaleString("en-US");
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

/** Signed percent for KPI deltas, e.g. "+15.3%" / "-8.2%". */
export function formatSignedPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

/**
 * Period-over-period change as a percent of the previous value. `null` when
 * there is no previous baseline to divide by.
 */
export function periodChangePercent(
  delta: number,
  current: number,
): number | null {
  const previous = current - delta;
  if (previous === 0) {
    return null;
  }
  return (delta / previous) * 100;
}

export type SnapshotKpiId =
  | "impressions"
  | "profileVisits"
  | "engagementRate"
  | "followers";

export interface SnapshotKpi {
  id: SnapshotKpiId;
  title: string;
  value: string;
  changePercent: number | null;
}

/** Four snapshot tiles, in the design's left-to-right order. */
export function snapshotKpis(snapshot: SnapshotData): SnapshotKpi[] {
  return [
    {
      id: "impressions",
      title: "Total Impressions",
      value: formatCompact(snapshot.impressions),
      changePercent: null,
    },
    {
      id: "profileVisits",
      title: "Profile Visits",
      value: formatCompact(snapshot.profileVisits),
      changePercent: null,
    },
    {
      id: "engagementRate",
      title: "Engagement Rate",
      value: formatPercent(snapshot.engagementRate),
      changePercent: null,
    },
    {
      id: "followers",
      title: "Followers",
      value: formatCompact(snapshot.followers),
      changePercent: periodChangePercent(
        snapshot.followerDeltaWeek,
        snapshot.followers,
      ),
    },
  ];
}

export function growthSummaryLabel(
  change: number,
  percent: number,
  windowSize: GrowthWindow,
): string {
  if (change === 0) {
    return `No change in the last ${windowSize} days`;
  }

  const signedCount = `${change > 0 ? "+" : ""}${formatCount(change)}`;
  return `${signedCount} followers in the last ${windowSize} days (${formatSignedPercent(percent)})`;
}

export type Trend = "up" | "down" | "flat";

export function trendOf(delta: number): Trend {
  if (delta > 0) {
    return "up";
  }
  if (delta < 0) {
    return "down";
  }
  return "flat";
}
