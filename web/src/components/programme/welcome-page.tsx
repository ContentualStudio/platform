"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Birthstone } from "next/font/google";
import {
  AlertCircle,
  CheckSquare,
  ChevronLeft,
  Clock3,
  Play,
  RotateCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  useBeginProgrammeMutation,
  useStartProgrammeMutation,
} from "@/hooks/challenge-setup/use-challenge-setup-mutations";
import {
  ChallengeSetupServiceError,
  getProgrammeWelcome,
  getWelcomeContent,
} from "@/services/challenge-setup.service";
import type {
  Programme,
  ProgrammeStartState,
  ProgrammeWelcome,
} from "@/schemas/challenge-setup.schema";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const birthstone = Birthstone({
  subsets: ["latin"],
  weight: "400",
});

interface WelcomePageProps {
  name: string | null;
  /** A programme chosen from the eligible list. Omitted for the matched programme. */
  slug?: string;
  /** Where the page was opened from, when that place deserves a way back. */
  back?: { href: string; label: string };
}

async function matchedWelcome(): Promise<ProgrammeWelcome> {
  return { programme: await getWelcomeContent(), start: "startable" };
}

export function WelcomePage({ back, name, slug }: WelcomePageProps) {
  const router = useRouter();
  const eyebrow = slug ? "Welcome to your challenge" : "Welcome to your first challenge";

  const content = useQuery({
    queryKey: slug ? ["programme-welcome", slug] : ["welcome-content"],
    queryFn: slug ? () => getProgrammeWelcome(slug) : matchedWelcome,
    retry: 1,
  });

  const begin = useBeginProgrammeMutation();
  const start = useStartProgrammeMutation();
  const mutation = slug ? start : begin;

  function handleBegin() {
    if (content.data?.start !== "startable" || mutation.isPending) {
      return;
    }

    const onSuccess = () => router.replace("/dashboard");

    if (slug) {
      start.mutate(slug, { onSuccess });
    } else {
      begin.mutate(undefined, { onSuccess });
    }
  }

  if (content.isError) {
    return <ContentError onRetry={() => void content.refetch()} />;
  }

  if (!content.data) {
    return <WelcomeSkeleton eyebrow={eyebrow} name={name} />;
  }

  const canBegin = content.data.start === "startable";

  return (
    <main className="flex min-h-dvh w-full flex-col items-center overflow-y-auto bg-background text-foreground">
      <WelcomeHero
        back={back}
        beginError={mutation.isError ? mutation.error : null}
        eyebrow={eyebrow}
        isPending={mutation.isPending}
        name={name}
        onBegin={handleBegin}
        programme={content.data.programme}
        start={content.data.start}
      />

      <WelcomeContent
        canBegin={canBegin}
        isPending={mutation.isPending}
        onBegin={handleBegin}
        programme={content.data.programme}
      />
    </main>
  );
}

function WelcomeHero({
  back,
  beginError,
  eyebrow,
  isPending,
  name,
  onBegin,
  programme,
  start,
}: {
  back?: { href: string; label: string };
  beginError: unknown;
  eyebrow: string;
  isPending: boolean;
  name: string | null;
  onBegin: () => void;
  programme: Programme;
  start: ProgrammeStartState;
}) {
  return (
    <section className="relative flex min-h-[85vh] w-full items-center justify-center overflow-hidden bg-immersive-surface">
      <Image
        alt=""
        aria-hidden="true"
        className="object-cover"
        fill
        priority
        src="/brand/challenge-hero-bg.jpg"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.5)_0%,rgba(0,0,0,0.2)_40%,rgba(0,0,0,0.4)_70%,rgba(0,0,0,0.7)_100%)]"
      />
      {back ? (
        <Link
          className="absolute top-6 left-6 z-3 inline-flex items-center gap-2 text-xs font-bold text-immersive-fg/75 transition-colors hover:text-immersive-fg"
          href={back.href}
        >
          <ChevronLeft aria-hidden className="size-3.5" strokeWidth={2.4} />
          {back.label}
        </Link>
      ) : null}

      <div className="relative z-2 mx-6 w-[90%] max-w-160 rounded-[28px] border border-white/12 bg-white/8 px-13 py-12 text-center shadow-lifted backdrop-blur-xl dark:border-white/8 dark:bg-black/40">
        <p className="mb-1 text-[15px] font-medium uppercase tracking-[0.04em] text-immersive-fg/70">
          {eyebrow}{name ? "," : ""}
        </p>
        {name ? (
          <p
            className={cn(
              birthstone.className,
              "mb-3 text-[42px] leading-none text-[#ff5a1f]",
            )}
          >
            {name}!
          </p>
        ) : null}
        <h1 className="mx-auto mb-4 max-w-130 text-[clamp(2.625rem,6vw,4.25rem)] font-bold leading-[1.08] tracking-[-0.03em] text-immersive-fg text-balance">
          {programmeTitle(programme.title)}
        </h1>
        <p className="mx-auto mb-7 max-w-120 text-[17px] leading-relaxed text-immersive-fg/70">
          This challenge is broken down into daily tasks designed to help you
          see results!
        </p>
        {start === "startable" ? (
          <BeginButton isPending={isPending} onClick={onBegin}>
            Get Started
          </BeginButton>
        ) : (
          <StartUnavailable state={start} />
        )}
        {beginError ? <BeginError error={beginError} /> : null}
      </div>
    </section>
  );
}

function WelcomeContent({
  canBegin,
  isPending,
  onBegin,
  programme,
}: {
  canBegin: boolean;
  isPending: boolean;
  onBegin: () => void;
  programme: Programme;
}) {
  return (
    <>
      <section className="mx-6 mt-15 mb-12 w-[calc(100%-3rem)] max-w-250 rounded-4xl bg-surface-raised px-12 py-12 shadow-raised max-md:px-7 max-md:py-9">
        <div className="grid grid-cols-[1fr_1px_1fr_1px_1fr] items-stretch gap-8 max-md:grid-cols-1 max-md:gap-6">
          <OverviewItem
            body={overviewPurpose(programme)}
            icon={<Clock3 aria-hidden className="size-4.5 opacity-50" />}
            title="Purpose:"
          />
          <div className="bg-[#eee] max-md:hidden dark:bg-[#333]" />
          <OverviewItem
            body={`${programme.durationDays} days, ${programme.durationDays} small wins.`}
            icon={<Clock3 aria-hidden className="size-4.5 opacity-50" />}
            title="Duration:"
          />
          <div className="bg-[#eee] max-md:hidden dark:bg-[#333]" />
          <OverviewItem
            body="Each day unlocks a bite-sized challenge, tutorial, and tip to help you improve and post consistently."
            icon={<CheckSquare aria-hidden className="size-4.5 opacity-50" />}
            title="Format:"
          />
        </div>
      </section>

      <section className="mx-6 mb-6 flex w-[calc(100%-3rem)] max-w-250 items-center gap-4">
        <div className="relative h-1.5 flex-1 rounded-full bg-surface dark:bg-[#333]">
          <div className="absolute inset-y-0 left-0 w-[20%] rounded-full bg-[#ff5a1f]" />
        </div>
        <span className="whitespace-nowrap text-sm font-semibold text-foreground">
          Day 1/{programme.durationDays} · Ready to begin
        </span>
      </section>

      <section className="mx-6 mb-16 grid w-[calc(100%-3rem)] max-w-250 grid-cols-[0.6fr_1fr] items-start gap-12 max-md:grid-cols-1 max-md:gap-8">
        <h2 className="font-georgia text-[clamp(3rem,7vw,4.5rem)] font-normal italic leading-[1.05] text-foreground">
          How it
          <br />
          works:
        </h2>
        <div className="flex flex-col gap-8">
          <HowItem title="Daily Challenge Flow:">
            <ol className="list-decimal space-y-1 pl-5">
              <li>Unlock today&apos;s challenge.</li>
              <li>Watch/read a short tutorial (1–2 min).</li>
              <li>Create and post using the prompt or tip.</li>
              <li>Mark complete to earn streak points or badges.</li>
            </ol>
          </HowItem>
          <HowItem title="Win Streaks & Rewards:">
            <p>
              Earn badges by completing each challenge. Get on a roll with streak
              milestones. Unlock the exclusive Momentum Badge for consistency.
            </p>
          </HowItem>
          <HowItem title="Reminders & Guidance:">
            <p>
              You&apos;ll receive reminders, templates, and helpful tips to stay
              on track.
            </p>
          </HowItem>
        </div>
      </section>

      {programme.founderVideo ? (
        <section className="mx-6 mb-16 grid w-[calc(100%-3rem)] max-w-250 grid-cols-2 overflow-hidden rounded-2xl border border-[#e8e8e8] dark:border-foreground max-md:grid-cols-1">
          <div className="relative flex min-h-75 items-center justify-center bg-[#111]">
            <iframe
              allow="fullscreen; picture-in-picture"
              allowFullScreen
              // oxlint-disable-next-line iframe-missing-sandbox
              sandbox="allow-scripts allow-same-origin allow-presentation"
              className="absolute inset-0 h-full min-h-75 w-full"
              src={`https://player.vimeo.com/video/${programme.founderVideo.vimeoId}`}
              title={programme.founderVideo.title ?? "Founder video"}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-black/20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none flex size-16 items-center justify-center rounded-full bg-white/20"
            >
              <Play className="size-6 fill-white text-white" />
            </div>
          </div>
          <div className="flex min-h-75 items-center bg-[#ff5a1f] p-12 max-sm:min-h-60 max-sm:p-8">
            <h2 className="text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-[1.15] text-white">
              Watch our
              <br />
              <em>breakdown</em>
              <br />
              video to get
              <br />
              started!
            </h2>
          </div>
        </section>
      ) : null}

      <section className="relative w-full max-w-225 px-6 py-15 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 size-125 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgb(255_90_31_/_0.08)_0%,transparent_70%)] max-md:size-100 dark:bg-[radial-gradient(ellipse,rgb(255_90_31_/_0.04)_0%,transparent_70%)]"
        />
        <div className="relative z-1">
          <h2 className="mb-8 text-[clamp(2.25rem,5vw,3.25rem)] font-semibold leading-[1.1] text-foreground">
            Track your daily tasks.
          </h2>
          {canBegin ? (
            <BeginButton isPending={isPending} onClick={onBegin}>
              View Here
            </BeginButton>
          ) : null}
        </div>
      </section>
    </>
  );
}

function programmeTitle(title: string) {
  const words = title.trim().split(/\s+/);
  if (words.length < 3) {
    return title;
  }

  const breakAt = Math.ceil(words.length / 2);
  return (
    <>
      {words.slice(0, breakAt).join(" ")}
      <br />
      {words.slice(breakAt).join(" ")}
    </>
  );
}

function overviewPurpose(programme: Programme) {
  const focus = programme.snapshot?.find((item) => item.label === "Focus")?.value;
  if (focus) {
    return `This challenge helps you ${focus.toLowerCase()}.`;
  }

  if (programme.expectations?.body) {
    return firstSentence(programme.expectations.body);
  }

  return firstSentence(programme.description);
}

function firstSentence(text: string) {
  const match = text.match(/^[^.!?]+[.!?]/);
  return match?.[0]?.trim() ?? text;
}

function OverviewItem({
  body,
  icon,
  title,
}: {
  body: string;
  icon: ReactNode;
  title: string;
}) {
  return (
    <article className="text-center">
      <div className="mx-auto mb-4 flex size-10 items-center justify-center rounded-full border-2 border-[#e0e0e0] text-muted dark:border-[#444]">
        {icon}
      </div>
      <h2 className="mb-2 text-[15px] font-semibold text-foreground">{title}</h2>
      <p className="text-sm leading-relaxed text-muted">{body}</p>
    </article>
  );
}

function HowItem({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <article>
      <h3 className="mb-2 text-base font-semibold text-foreground">{title}</h3>
      <div className="text-[15px] leading-relaxed text-muted">{children}</div>
    </article>
  );
}

function BeginButton({
  children,
  isPending,
  onClick,
}: {
  children: ReactNode;
  isPending: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className="inline-flex min-h-0 items-center justify-center gap-2 rounded-full bg-[#ff5a1f] px-13 py-4 text-[17px] font-semibold text-white shadow-[0_8px_24px_rgb(255_90_31/0.3)] transition hover:-translate-y-0.5 hover:bg-[#e04e15] hover:shadow-[0_12px_32px_rgb(255_90_31/0.4)] disabled:pointer-events-none disabled:opacity-40"
      disabled={isPending}
      onClick={onClick}
      type="button"
    >
      {isPending ? <Spinner data-icon="inline-start" /> : null}
      {children}
    </button>
  );
}

const START_UNAVAILABLE: Record<
  Exclude<ProgrammeStartState, "startable">,
  { message: string; href: string; action: string }
> = {
  active: {
    message: "You're already on this programme.",
    href: "/programs",
    action: "Go to your programme",
  },
  another_active: {
    message: "Finish your current programme before starting this one.",
    href: "/programs",
    action: "View current programme",
  },
  setup_incomplete: {
    message: "Finish your setup to start a programme.",
    href: "/challenge-setup",
    action: "Continue setup",
  },
  locked: {
    message: "This programme hasn't been unlocked for you yet.",
    href: "/programs/available",
    action: "Back to programmes",
  },
  requires_upgrade: {
    message: "This programme is part of a paid plan.",
    href: "/settings/account",
    action: "See plans",
  },
};

function StartUnavailable({
  state,
}: {
  state: Exclude<ProgrammeStartState, "startable">;
}) {
  const { message, href, action } = START_UNAVAILABLE[state];

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-[15px] text-immersive-fg/80">{message}</p>
      <Link
        className="inline-flex items-center justify-center rounded-full bg-[#ff5a1f] px-10 py-3.5 text-[16px] font-semibold text-white transition hover:bg-[#e04e15]"
        href={href}
      >
        {action}
      </Link>
    </div>
  );
}

// Refusals the member can understand and act on; anything else is a retry.
const EXPLAINED_START_ERRORS = new Set([
  "PROGRAMME_ALREADY_ACTIVE",
  "PROGRAMME_LOCKED",
  "PROGRAMME_NOT_AVAILABLE",
  "SETUP_INCOMPLETE",
]);

function BeginError({ error }: { error: unknown }) {
  const code = error instanceof ChallengeSetupServiceError ? error.code : null;

  if (code && EXPLAINED_START_ERRORS.has(code)) {
    return (
      <p className="mt-4 text-center text-sm text-destructive">{(error as Error).message}</p>
    );
  }

  if (code === "PROGRAMME_REQUIRES_UPGRADE") {
    return (
      <p className="mt-4 text-center text-sm text-destructive">
        {(error as Error).message}{" "}
        <Link className="font-semibold underline" href="/settings/account">
          See plans
        </Link>
      </p>
    );
  }

  return (
    <p className="mt-4 text-center text-sm text-destructive">
      Couldn&apos;t begin the programme. Please try again.
    </p>
  );
}

function WelcomeSkeleton({ eyebrow, name }: { eyebrow: string; name: string | null }) {
  return (
    <main className="flex min-h-dvh w-full animate-pulse flex-col items-center overflow-hidden bg-background">
      <section className="flex min-h-[85vh] w-full items-center justify-center bg-immersive-surface px-6">
        <div className="mx-6 w-[90%] max-w-160 rounded-[28px] border border-white/12 bg-white/5 px-13 py-12 text-center dark:border-white/8 dark:bg-black/40">
          <p className="text-[15px] uppercase tracking-[0.04em] text-immersive-fg/50">
            {eyebrow}{name ? "," : ""}
          </p>
          {name ? (
            <p
              className={cn(
                birthstone.className,
                "mb-3 text-[42px] leading-none text-[#ff5a1f]",
              )}
            >
              {name}!
            </p>
          ) : null}
          <div className="mx-auto mb-4 h-16 w-full max-w-105 rounded-4xl bg-white/10" />
          <div className="mx-auto mb-7 h-6 w-full max-w-90 rounded-2xl bg-white/10" />
          <div className="mx-auto h-14 w-40 rounded-full bg-white/10" />
        </div>
      </section>
      <div className="my-12 grid w-full max-w-250 grid-cols-3 gap-8 rounded-4xl bg-surface p-12 max-md:grid-cols-1">
        {Array.from({ length: 3 }).map((_, index) => (
          <div className="h-28 rounded-4xl bg-background" key={index} />
        ))}
      </div>
    </main>
  );
}

function ContentError({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-background px-6">
      <div className="flex w-full max-w-140 flex-col items-center gap-4 rounded-2xl bg-surface p-10 text-center">
        <AlertCircle className="size-8 text-destructive" />
        <div>
          <p className="font-semibold text-foreground">
            We couldn&apos;t load your programme
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Check your connection and try again.
          </p>
        </div>
        <Button onClick={onRetry} variant="outline">
          <RotateCw className="size-4" />
          Retry
        </Button>
      </div>
    </main>
  );
}
