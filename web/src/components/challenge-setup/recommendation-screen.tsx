"use client";

import { Star, Zap } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { CeeMascot } from "@/components/brand/cee-mascot";
import { ProgrammeFeatureIcon } from "@/components/challenge-setup/programme-feature-icon";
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
    <div className="mx-auto flex min-h-screen w-full max-w-175 flex-col items-center px-6 py-10">
      <div aria-hidden className="relative mb-3.5 size-28">
        <CeeMascot className="absolute inset-3" expression="idle" size={88} />
      </div>

      <h2 className="mb-0.5 text-center text-2xl font-black text-foreground">
        Here are some custom challenges
      </h2>
      <p className="mb-16 text-center text-xl italic text-foreground">
        based on your results!
      </p>

      <article className="relative w-full min-h-100 overflow-hidden rounded-4xl shadow-soft">
        <Image
          alt=""
          aria-hidden
          className="absolute inset-0 object-cover dark:hidden"
          fill
          priority
          sizes="(min-width: 768px) 700px, 100vw"
          src="/brand/challenge-card-bg-light.png"
        />
        <Image
          alt=""
          aria-hidden
          className="absolute inset-0 hidden object-cover dark:block"
          fill
          priority
          sizes="(min-width: 768px) 700px, 100vw"
          src="/brand/challenge-card-bg-dark.png"
        />

        <div className="relative z-1 flex h-50 items-center justify-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-accent">
            <Zap aria-hidden className="size-7 text-white" strokeWidth={2} />
          </div>
        </div>

        <div className="relative z-1 px-8 pb-8 sm:px-12">
          <h3 className="text-5xl font-black leading-tight tracking-tight text-foreground">
            {programme.title}
          </h3>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {programme.description}
          </p>

          {programme.features.length > 0 ? (
            <div className="mt-6 flex flex-col gap-3">
              {programme.features.map((feature) => (
                <div className="flex items-center gap-3" key={feature.label}>
                  <ProgrammeFeatureIcon
                    className="size-4.5 shrink-0 text-foreground opacity-50"
                    icon={feature.icon}
                  />
                  <span className="text-[15px] text-foreground">
                    {feature.label}
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          <div className="my-6 h-px bg-surface" />

          <div className="flex items-center justify-between gap-4">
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
              <span className="text-[15px] font-semibold text-foreground">
                {programme.level}
              </span>
            </Meta>
            <Meta label="Duration">
              <span className="text-[15px] font-semibold text-foreground">
                {programme.durationLabel}
              </span>
            </Meta>
          </div>
        </div>
      </article>

      <button
        className="mt-6 flex h-15 w-full max-w-175 items-center justify-center rounded-full bg-foreground text-lg font-semibold text-background transition hover:opacity-90"
        onClick={onContinue}
        type="button"
      >
        Get Started
      </button>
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
      <span className="text-[13px] uppercase tracking-wide text-muted">
        {label}
      </span>
      {children}
    </div>
  );
}
