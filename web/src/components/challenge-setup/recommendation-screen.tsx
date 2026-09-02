"use client";

import { Star } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { CeeMascot } from "@/components/brand/cee-mascot";
import { Button } from "@/components/ui/button";
import { ProgrammeFeatureIcon } from "@/components/challenge-setup/programme-feature-icon";
import { coverForProgramme } from "@/lib/programme-cover";
import { cn } from "@/lib/utils";
import type { Programme } from "@/schemas/challenge-setup.schema";

interface RecommendationScreenProps {
  programme: Programme;
  onContinue: () => void;
}

export function RecommendationScreen({
  programme,
  onContinue,
}: RecommendationScreenProps) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-175 flex-col items-center px-6 py-16">
      <CeeMascot className="mb-3" expression="yes" size={112} />
      <h2 className="text-center text-2xl font-black text-foreground">
        Here are some custom challenges
      </h2>
      <p className="mb-10 text-center text-xl italic text-muted">
        based on your results!
      </p>

      <article className="w-full overflow-hidden rounded-4xl bg-surface shadow-soft">
        <div className="relative h-48">
          <Image
            alt=""
            aria-hidden
            className="object-cover dark:hidden"
            fill
            priority
            sizes="(min-width: 768px) 700px, 100vw"
            src={coverForProgramme(programme.id)}
          />
          <Image
            alt=""
            aria-hidden
            className="hidden object-cover dark:block"
            fill
            priority
            sizes="(min-width: 768px) 700px, 100vw"
            src="/brand/challenge-hero-bg.jpg"
          />
        </div>

        <div className="p-6 sm:p-8">
          <h3 className="text-4xl font-black leading-tight tracking-tight text-foreground">
            {programme.title}
          </h3>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {programme.description}
          </p>

          <div className="mt-5 flex flex-col gap-3">
            {programme.features.map((feature) => (
              <div className="flex items-center gap-3" key={feature.label}>
                <ProgrammeFeatureIcon
                  className="size-4.5 shrink-0 text-accent"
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
      </article>

      <Button className="mt-8 w-full max-w-140 rounded-full" onClick={onContinue} size="lg">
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
  children: ReactNode;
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
