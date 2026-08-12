import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChallengeDay } from "@/lib/challenge-progress";

// The day strip across the top of the active-challenge dashboard. Cells wrap
// rather than scroll, matching the export at every breakpoint.
export function ChallengeCalendar({ days }: { days: ChallengeDay[] }) {
  return (
    <ol className="mb-4 flex list-none flex-wrap gap-2 p-0">
      {days.map((day) => (
        <li
          aria-current={day.state === "active" ? "date" : undefined}
          className={cn(
            "flex h-20 w-16 flex-shrink-0 flex-col items-center justify-center gap-0.5 rounded-4xl bg-surface",
            day.state === "active" && "bg-accent text-accent-foreground",
            day.state === "upcoming" && "text-muted",
          )}
          key={day.date}
        >
          <span className="text-xs font-semibold uppercase">
            {day.weekdayLabel}
          </span>
          <span className="text-xl font-bold">{day.dayOfMonth}</span>
          {day.state === "completed" ? (
            <Check
              aria-label="Completed"
              className="size-4 text-success"
              strokeWidth={2.5}
            />
          ) : null}
          <span className="sr-only">
            Day {day.dayNumber}
            {day.state === "active" ? " — today" : ""}
          </span>
        </li>
      ))}
    </ol>
  );
}
