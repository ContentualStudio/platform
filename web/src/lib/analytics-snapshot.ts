import { z } from "zod";

export const analyticsSnapshotResponseSchema = z
  .object({
    connected: z.boolean(),
    snapshot: z
      .object({
        connectedSince: z.string().min(1),
        followerDeltaWeek: z.number().int().nullable(),
        followers: z.number().int().nonnegative(),
      })
      .nullable(),
  })
  .strict();

export type AnalyticsSnapshotResponse = z.infer<
  typeof analyticsSnapshotResponseSchema
>;

export type AnalyticsSnapshot = NonNullable<
  AnalyticsSnapshotResponse["snapshot"]
>;

export type DashboardAnalyticsState =
  | { kind: "disconnected" }
  | { kind: "no-history" }
  | { kind: "ready"; snapshot: AnalyticsSnapshot };

export function toDashboardAnalyticsState(
  response: AnalyticsSnapshotResponse,
): DashboardAnalyticsState {
  if (!response.connected) {
    return { kind: "disconnected" };
  }

  if (!response.snapshot) {
    return { kind: "no-history" };
  }

  return { kind: "ready", snapshot: response.snapshot };
}

export function formatFollowerDelta(delta: number): string {
  if (delta === 0) {
    return "No change this week";
  }

  return `${delta > 0 ? "+" : ""}${delta.toLocaleString("en-US")} this week`;
}
