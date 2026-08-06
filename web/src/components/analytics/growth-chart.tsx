"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  formatCompact,
  formatCount,
  type GrowthPoint,
} from "@/components/analytics/data";

const chartConfig = {
  value: { label: "Followers", color: "var(--ds-accent)" },
} satisfies ChartConfig;

// Hoisted so it isn't redefined as a nested component on every render.
function formatFollowersTooltip(value: unknown) {
  return (
    <span className="font-mono font-medium tabular-nums text-foreground">
      {formatCount(Number(value))} followers
    </span>
  );
}

/**
 * Full-width follower line chart with dots. Recharts' accessibilityLayer gives
 * keyboard navigation of points; the tooltip exposes date + follower count for
 * both pointer and keyboard.
 */
export function GrowthChart({ data }: { data: GrowthPoint[] }) {
  return (
    <ChartContainer className="aspect-auto h-[260px] w-full" config={chartConfig}>
      <LineChart
        accessibilityLayer
        data={data}
        margin={{ left: 4, right: 12, top: 12, bottom: 4 }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          axisLine={false}
          dataKey="day"
          minTickGap={24}
          tickLine={false}
          tickMargin={8}
        />
        <YAxis
          axisLine={false}
          tickFormatter={(value: number) => formatCompact(value)}
          tickLine={false}
          tickMargin={8}
          width={44}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={formatFollowersTooltip}
            />
          }
        />
        <Line
          dataKey="value"
          dot={{ fill: "var(--color-value)", r: 3 }}
          activeDot={{ r: 5 }}
          stroke="var(--color-value)"
          strokeWidth={2.5}
          type="monotone"
        />
      </LineChart>
    </ChartContainer>
  );
}
