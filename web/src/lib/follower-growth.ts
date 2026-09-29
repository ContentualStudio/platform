import { z } from "zod";
import type { GrowthPoint, GrowthWindow } from "@/components/analytics/data";
import { MS_PER_DAY, parseDateKey } from "./challenge-progress";

export const followerGrowthResponseSchema = z.discriminatedUnion("connected", [
  z.object({ connected: z.literal(false) }).strict(),
  z
    .object({
      connected: z.literal(true),
      today: z.iso.date(),
      points: z.array(
        z
          .object({
            date: z.iso.date(),
            followers: z.number().int().nonnegative(),
          })
          .strict(),
      ),
    })
    .strict(),
]);

export type FollowerGrowthResponse = z.infer<typeof followerGrowthResponseSchema>;

export type ConnectedFollowerGrowth = Extract<
  FollowerGrowthResponse,
  { connected: true }
>;

// Pinned to UTC, like the dates it formats, so a label never shifts a day in
// the viewer's timezone.
const dayLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/**
 * The snapshots inside a window ending on the user's local today — `window`
 * days including today — as chart points, oldest first.
 */
export function growthWindowPoints(
  growth: ConnectedFollowerGrowth,
  window: GrowthWindow,
): GrowthPoint[] {
  const start = parseDateKey(growth.today).getTime() - (window - 1) * MS_PER_DAY;

  return growth.points
    .map((point) => ({ date: parseDateKey(point.date), value: point.followers }))
    .filter((point) => point.date.getTime() >= start)
    .map((point) => ({ day: dayLabel.format(point.date), value: point.value }));
}

export interface GrowthChange {
  change: number;
  percent: number;
}

/** Latest in-window value minus the earliest; a single point is no change. */
export function growthChange(points: readonly GrowthPoint[]): GrowthChange {
  const first = points[0]?.value ?? 0;
  const last = points[points.length - 1]?.value ?? 0;
  const change = last - first;

  return { change, percent: first ? (change / first) * 100 : 0 };
}
