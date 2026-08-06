"use client";

import { Check } from "lucide-react";
import {
  platformOptions,
  livePlatforms,
  type PlatformOption,
} from "@/schemas/onboarding.schema";
import { cn } from "@/lib/utils";
import { OnboardingHeading } from "./onboarding-heading";

interface PlatformsStepProps {
  value?: PlatformOption[];
  onChange: (value: PlatformOption[]) => void;
}

// Stable empty selection: a fresh `[]` default would change identity per render.
const NO_PLATFORMS: PlatformOption[] = [];

export function PlatformsStep({
  value = NO_PLATFORMS,
  onChange,
}: PlatformsStepProps) {
  function toggle(option: PlatformOption) {
    if (value.includes(option)) {
      onChange(value.filter((item) => item !== option));
    } else {
      onChange([...value, option]);
    }
  }

  return (
    <div className="flex w-full flex-col items-start">
      <OnboardingHeading
        accent="content"
        className="mb-6 text-2xl md:text-4xl font-semibold tracking-tight text-foreground"
        text="Where do you create content?"
      />
      <div className="mb-12 flex w-full flex-col gap-2">
        {platformOptions.map((option) => {
          const selected = value.includes(option);

          return (
            <button
              className={cn(
                "flex min-h-[52px] w-full items-center justify-between rounded-[13px] px-5 text-left text-base transition-colors",
                selected
                  ? "bg-accent text-accent-foreground"
                  : "bg-control text-foreground hover:bg-control-hover",
              )}
              key={option}
              onClick={() => toggle(option)}
              type="button"
            >
              <span className="flex items-center justify-between gap-2">
                {option}
              </span>
              <span className="flex items-center gap-2">
                {!livePlatforms.has(option) ? (
                  <span className="rounded bg-border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Coming soon
                  </span>
                ) : null}
                {selected ? <Check className="size-5 shrink-0" /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
