"use client";

import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Programme } from "@/schemas/challenge-setup.schema";
import { ProgrammeFeatureIcon } from "./programme-feature-icon";

interface RecommendationScreenProps {
  programme: Programme;
  onContinue: () => void;
}

export function RecommendationScreen({
  programme,
  onContinue,
}: RecommendationScreenProps) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[720px] flex-col items-center px-6 py-16">
      <h2 className="text-center text-2xl font-semibold text-foreground">
        Here are some custom challenges
      </h2>
      <p className="mb-8 text-center text-xl italic text-muted-foreground">
        based on your results!
      </p>

      <div className="w-full overflow-hidden rounded-[28px] bg-surface">
        <div className="flex h-40 items-center justify-center bg-accent">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-accent-foreground/15 text-accent-foreground">
            <ProgrammeFeatureIcon
              className="size-8"
              icon={programme.features[0]?.icon ?? "clock"}
            />
          </span>
        </div>

        <div className="p-6">
          <h3 className="text-2xl font-bold tracking-tight text-foreground">
            {programme.title}
          </h3>
          <p className="mt-2 text-[15px] text-muted-foreground">
            {programme.description}
          </p>

          <div className="mt-5 flex flex-col gap-3">
            {programme.features.map((feature) => (
              <div className="flex items-center gap-3" key={feature.label}>
                <ProgrammeFeatureIcon
                  className="size-[18px] shrink-0 text-accent"
                  icon={feature.icon}
                />
                <span className="text-sm text-foreground">{feature.label}</span>
              </div>
            ))}
          </div>

          <div className="my-5 h-px bg-border" />

          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <Meta label="Difficulty">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    className={cn(
                      "size-4",
                      index < programme.difficulty
                        ? "fill-foreground text-foreground"
                        : "text-border",
                    )}
                    key={index}
                  />
                ))}
              </div>
            </Meta>
            <Meta label="Level">
              <span className="text-sm font-semibold text-foreground">
                {programme.level}
              </span>
            </Meta>
            <Meta label="Duration">
              <span className="text-sm font-semibold text-foreground">
                {programme.durationLabel}
              </span>
            </Meta>
          </div>
        </div>
      </div>

      <Button
        className="mt-8 w-full max-w-[560px]"
        onClick={onContinue}
        size="lg"
      >
        Get Started
      </Button>
    </div>
  );
}

function Meta({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </span>
      {children}
    </div>
  );
}
