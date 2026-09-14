"use client";

import * as React from "react";
import { ArrowRight, Check, Lock, Sparkles } from "lucide-react";
import Link from "next/link";
import { markEligibleProgrammesSeenAction } from "@/actions/eligible-programmes";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import type { EligibleProgramme } from "@/schemas/eligible-programme.schema";

interface EligibleProgrammesViewProps {
  /**
   * The programme the user is already set up on. Until the start path accepts
   * a programme slug, this is the only one whose Welcome Page can be reached
   * without starting the wrong programme.
   */
  assignedSlug: string | null;
  programmes: EligibleProgramme[];
}

export function EligibleProgrammesView({
  assignedSlug,
  programmes,
}: EligibleProgrammesViewProps) {
  // Held from the first render so the newly-unlocked treatment survives the
  // call that clears it. Without this the badges would vanish under the
  // reader's eyes the moment the page settled.
  const [newlyUnlocked] = React.useState(
    () =>
      new Set(
        programmes
          .filter((row) => row.locked && row.newlyUnlocked)
          .map((row) => row.slug),
      ),
  );
  const [startingSlug, setStartingSlug] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (newlyUnlocked.size === 0) {
      return;
    }

    // Fire and forget: failing to clear the watermark shows the treatment
    // again next visit, which is a far better failure than blocking the list.
    void markEligibleProgrammesSeenAction();
  }, [newlyUnlocked]);

  if (programmes.length === 0) {
    return (
      <main className="w-full pb-14">
        <EligibleHeader count={0} />
        <section
          aria-labelledby="eligible-empty-title"
          className="rounded-2xl bg-surface p-7.5 text-center"
        >
          <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-background text-muted">
            <Lock aria-hidden className="size-5" />
          </span>
          <h2
            className="text-xl font-bold tracking-tight text-foreground"
            id="eligible-empty-title"
          >
            No programmes available yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-loose text-muted">
            Nothing is open to you right now. Keep going with your current work
            — programmes unlock as you make progress.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="w-full pb-14">
      <EligibleHeader count={programmes.length} />
      <ul className="grid grid-cols-1 gap-5.5 md:grid-cols-2 xl:grid-cols-3">
        {programmes.map((programme) => (
          <EligibleProgrammeCard
            isNew={newlyUnlocked.has(programme.slug)}
            key={programme.slug}
            onStart={() => setStartingSlug(programme.slug)}
            programme={programme}
            startable={programme.slug === assignedSlug}
            busy={startingSlug !== null}
            starting={startingSlug === programme.slug}
          />
        ))}
      </ul>
    </main>
  );
}

function EligibleHeader({ count }: { count: number }) {
  return (
    <header className="mb-6">
      <p className="mb-2 text-xs font-extrabold uppercase text-accent">
        Available to you
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Start a programme
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-loose text-muted">
        {count === 0
          ? "Programmes you unlock will appear here."
          : "Everything here is open to you now. Choosing one takes you to its welcome page — nothing starts until you say so."}
      </p>
    </header>
  );
}

function EligibleProgrammeCard({
  isNew,
  onStart,
  busy,
  programme,
  startable,
  starting,
}: {
  isNew: boolean;
  onStart: () => void;
  /** A start is in flight somewhere in the list. */
  busy: boolean;
  programme: EligibleProgramme;
  startable: boolean;
  /** This card is the one starting, so it shows the spinner. */
  starting: boolean;
}) {
  return (
    <li
      className={cn(
        "relative flex min-h-64 flex-col rounded-2xl bg-surface p-6",
        isNew && "shadow-[inset_0_0_0_2px_var(--accent)]",
      )}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {isNew ? (
          <span className="flex items-center gap-1.5 rounded-full bg-accent/12 px-3 py-1.5 text-2xs font-extrabold uppercase text-accent">
            <Sparkles aria-hidden className="size-3.5" />
            Newly unlocked
          </span>
        ) : null}
        {/*
          Only a gated programme is worth calling unlocked. An unlock record
          against an always-open programme is real but says nothing to the
          user — they could always have started it.
        */}
        {programme.locked && programme.unlocked && !isNew ? (
          <span className="rounded-full bg-background px-3 py-1.5 text-2xs font-bold text-muted">
            Unlocked
          </span>
        ) : null}
        {programme.requiresUpgrade ? (
          <span className="flex items-center gap-1.5 rounded-full bg-accent/12 px-3 py-1.5 text-2xs font-extrabold uppercase text-accent">
            <Lock aria-hidden className="size-3.5" />
            {programme.minimumTier === "pro" ? "Pro plan" : "Creator plan"}
          </span>
        ) : null}
        {programme.track ? (
          <span className="rounded-full bg-background px-3 py-1.5 text-2xs font-bold text-muted">
            {programme.track}
          </span>
        ) : null}
        {programme.durationLabel ? (
          <span className="rounded-full bg-background px-3 py-1.5 text-2xs font-bold text-muted">
            {programme.durationLabel}
          </span>
        ) : null}
      </div>

      <h2 className="text-xl font-bold leading-normal tracking-tight text-foreground">
        {programme.title}
      </h2>
      {programme.description ? (
        <p className="mt-2 line-clamp-3 text-sm leading-loose text-muted">
          {programme.description}
        </p>
      ) : null}

      <div className="mt-auto pt-5">
        {programme.active ? (
          <span className="flex items-center gap-2 text-sm font-bold text-success">
            <Check aria-hidden className="size-4" strokeWidth={3} />
            Currently active
          </span>
        ) : programme.requiresUpgrade ? (
          // Above the user's plan: listed so the path is visible, started
          // only after an upgrade. The api refuses the start either way.
          <div>
            <Button
              asChild
              className="h-11.5 w-full rounded-full bg-accent text-sm font-bold text-accent-foreground hover:opacity-90"
            >
              <Link href="/settings/account">
                <Lock aria-hidden className="size-4" />
                Upgrade to unlock
              </Link>
            </Button>
            <p className="mt-2 text-2xs font-medium text-muted">
              Included with the {programme.minimumTier === "pro" ? "Pro" : "Creator"} plan.
            </p>
          </div>
        ) : startable ? (
          <Button
            asChild
            className="h-11.5 w-full rounded-full bg-accent text-sm font-bold text-accent-foreground hover:opacity-90"
            disabled={busy}
          >
            <Link href="/challenge-setup/welcome" onClick={onStart}>
              {starting ? <Spinner className="size-4" /> : null}
              Start programme
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </Button>
        ) : (
          // Switching to a different programme needs a start path that takes a
          // slug, which does not exist yet. Sending the user to the Welcome
          // Page regardless would start the programme they were already
          // assigned — the wrong one — so the offer is withheld rather than
          // made falsely.
          <div>
            <Button
              className="h-11.5 w-full rounded-full bg-accent text-sm font-bold text-accent-foreground"
              disabled
              type="button"
            >
              Start programme
            </Button>
            <p className="mt-2 text-2xs font-medium text-muted">
              Switching programmes is not available yet.
            </p>
          </div>
        )}
      </div>
    </li>
  );
}
