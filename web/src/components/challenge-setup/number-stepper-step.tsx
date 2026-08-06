"use client";

import { OnboardingHeading } from "@/components/onboarding/onboarding-heading";
import { cn } from "@/lib/utils";

interface NumberStepperStepProps {
  heading: string;
  accent?: string;
  value?: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}

export function NumberStepperStep({
  heading,
  accent,
  value,
  min = 1,
  max = 7,
  onChange,
}: NumberStepperStepProps) {
  const options = Array.from(
    { length: max - min + 1 },
    (_, index) => min + index,
  );

  return (
    <div className="flex w-full flex-col items-start">
      <OnboardingHeading
        accent={accent}
        className="mb-8 text-2xl font-semibold tracking-tight text-foreground md:text-4xl"
        text={heading}
      />
      <div className="mb-12 grid w-full grid-cols-4 gap-2 sm:grid-cols-7">
        {options.map((option) => (
          <button
            className={cn(
              "flex min-h-14 items-center justify-center rounded-[13px] text-lg font-semibold transition-colors",
              value === option
                ? "bg-accent text-accent-foreground"
                : "bg-control text-foreground hover:bg-control-hover",
            )}
            key={option}
            onClick={() => onChange(option)}
            type="button"
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
