"use client";

import { Check } from "lucide-react";
import { OnboardingHeading } from "@/components/onboarding/onboarding-heading";
import { cn } from "@/lib/utils";
import {
  weekdayOptions,
  type Weekday,
} from "@/schemas/challenge-setup.schema";

interface WeekdayStepProps {
  heading: string;
  accent?: string;
  value?: Weekday[];
  onChange: (value: Weekday[]) => void;
}

// Stable empty selection: a fresh `[]` default would change identity per render.
const NO_SELECTION: Weekday[] = [];

export function WeekdayStep({
  heading,
  accent,
  value = NO_SELECTION,
  onChange,
}: WeekdayStepProps) {
  function toggle(day: Weekday) {
    onChange(
      value.includes(day)
        ? value.filter((item) => item !== day)
        : [...value, day],
    );
  }

  return (
    <div className="flex w-full flex-col items-start">
      <OnboardingHeading
        accent={accent}
        className="mb-6 text-2xl font-semibold tracking-tight text-foreground md:text-4xl"
        text={heading}
      />
      <div className="mb-12 flex w-full flex-col gap-2">
        {weekdayOptions.map((day) => {
          const selected = value.includes(day);

          return (
            <button
              className={cn(
                "flex min-h-[52px] w-full items-center justify-between rounded-[13px] px-5 text-left text-base transition-colors",
                selected
                  ? "bg-accent text-accent-foreground"
                  : "bg-control text-foreground hover:bg-control-hover",
              )}
              key={day}
              onClick={() => toggle(day)}
              type="button"
            >
              {day}
              {selected ? <Check className="size-5 shrink-0" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
