// Placeholder data + entitlement model for the Analytics UI. The shapes here
// mirror what a real Instagram analytics API would return so the components can
// be re-pointed at live data without structural change.

export type GrowthWindow = 7 | 30 | 90;

export interface GrowthPoint {
  day: string;
  value: number;
}

export type Plan = "free" | "creator";

export interface PlanEntitlements {
  windows: GrowthWindow[];
  defaultWindow: GrowthWindow;
  /** engagement rate / impressions / profile visits in the snapshot. */
  summaryMetrics: boolean;
  /** full Recent Posts list (Free only sees Top 3 by views). */
  recentPosts: boolean;
  /** max rows shown in Top Posts. */
  topPostsLimit: number;
}

export const PLAN_ENTITLEMENTS: Record<Plan, PlanEntitlements> = {
  free: {
    windows: [7],
    defaultWindow: 7,
    summaryMetrics: false,
    recentPosts: false,
    topPostsLimit: 3,
  },
  creator: {
    windows: [7, 30, 90],
    defaultWindow: 30,
    summaryMetrics: true,
    recentPosts: true,
    topPostsLimit: Number.POSITIVE_INFINITY,
  },
};

/** Default to 30d when permitted, else the longest permitted window. */
export function defaultWindowForPlan(plan: Plan): GrowthWindow {
  const { windows, defaultWindow } = PLAN_ENTITLEMENTS[plan];
  return windows.includes(defaultWindow)
    ? defaultWindow
    : windows[windows.length - 1];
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
  growth: Record<GrowthWindow, GrowthPoint[]>;
  recentPosts: PostRow[];
}

const GROWTH_DATA: Record<GrowthWindow, GrowthPoint[]> = {
  7: [
    { day: "Oct 1", value: 11500 },
    { day: "Oct 2", value: 11620 },
    { day: "Oct 3", value: 11780 },
    { day: "Oct 4", value: 11950 },
    { day: "Oct 5", value: 12100 },
    { day: "Oct 6", value: 12430 },
    { day: "Oct 7", value: 12847 },
  ],
  30: [
    { day: "Sep 8", value: 10200 },
    { day: "Sep 11", value: 10350 },
    { day: "Sep 14", value: 10580 },
    { day: "Sep 17", value: 10720 },
    { day: "Sep 20", value: 10950 },
    { day: "Sep 23", value: 11200 },
    { day: "Sep 26", value: 11450 },
    { day: "Sep 29", value: 11730 },
    { day: "Oct 2", value: 11980 },
    { day: "Oct 5", value: 12350 },
    { day: "Oct 7", value: 12847 },
  ],
  90: [
    { day: "Jul 12", value: 8600 },
    { day: "Jul 22", value: 8950 },
    { day: "Aug 1", value: 9200 },
    { day: "Aug 11", value: 9480 },
    { day: "Aug 21", value: 9750 },
    { day: "Sep 1", value: 10100 },
    { day: "Sep 11", value: 10450 },
    { day: "Sep 21", value: 10900 },
    { day: "Oct 1", value: 11500 },
    { day: "Oct 7", value: 12847 },
  ],
};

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
  growth: GROWTH_DATA,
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
