import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PLAN_ENTITLEMENTS,
  type GrowthWindow,
  type Plan,
} from "@/components/analytics/data";

const ALL_WINDOWS: { value: GrowthWindow; label: string }[] = [
  { value: 7, label: "7 Days" },
  { value: 30, label: "30 Days" },
  { value: 90, label: "90 Days" },
];

/**
 * Growth window pills. A window outside the plan's entitlement stays
 * selectable and carries a lock: selecting it shows the obscured result and
 * the upgrade explanation, which is how the design asks the gate to read.
 */
export function WindowSelector({
  value,
  plan,
  onChange,
}: {
  value: GrowthWindow;
  plan: Plan;
  onChange: (next: GrowthWindow) => void;
  onUpgrade?: () => void;
}) {
  const allowed = PLAN_ENTITLEMENTS[plan].windows;

  return (
    <div className="flex gap-2" role="group" aria-label="Growth window">
      {ALL_WINDOWS.map((option) => {
        const permitted = allowed.includes(option.value);
        const active = option.value === value;

        return (
          <button
            aria-pressed={active}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              active
                ? "bg-accent text-accent-foreground"
                : "bg-background text-muted-foreground hover:bg-control-hover",
              !permitted && !active && "opacity-60",
            )}
            key={option.value}
            onClick={() => onChange(option.value)}
            title={permitted ? undefined : "Available on the Creator plan"}
            type="button"
          >
            {permitted ? null : <Lock aria-hidden className="size-3.5" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
