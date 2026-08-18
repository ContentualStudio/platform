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
 * Growth window pills. Windows outside the plan's entitlement render disabled
 * with a lock affordance rather than being hidden.
 */
export function WindowSelector({
  value,
  plan,
  onChange,
  onUpgrade,
}: {
  value: GrowthWindow;
  plan: Plan;
  onChange: (next: GrowthWindow) => void;
  onUpgrade: () => void;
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
              "rounded-full px-5 py-2 text-sm font-semibold transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              active
                ? "bg-foreground text-background dark:bg-accent dark:text-accent-foreground"
                : "bg-background text-muted-foreground hover:bg-control-hover",
              !permitted && "cursor-not-allowed opacity-40 hover:bg-background",
            )}
            key={option.value}
            onClick={() => (permitted ? onChange(option.value) : onUpgrade())}
            title={permitted ? undefined : "Upgrade to unlock this window"}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
