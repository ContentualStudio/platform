"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckSquare, Clock3, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useBeginProgrammeMutation } from "@/hooks/challenge-setup/use-challenge-setup-mutations";
import { getWelcomeContent } from "@/services/challenge-setup.service";
import type { Programme } from "@/schemas/challenge-setup.schema";

interface WelcomePageProps {
  name: string;
}

export function WelcomePage({ name }: WelcomePageProps) {
  const router = useRouter();

  // Reads the assigned programme's authored content from the app-Postgres
  // mirror via the API — never Payload on the hot path. Drives loading /
  // error+retry states.
  const content = useQuery({
    queryKey: ["welcome-content"],
    queryFn: getWelcomeContent,
    retry: 1,
  });

  const begin = useBeginProgrammeMutation();

  // Begin is idempotent server-side; the client also guards against
  // double-taps while the request is in flight. On success (first start or a
  // repeat) the user is routed to the dashboard.
  function handleBegin() {
    if (!content.data || begin.isPending) {
      return;
    }

    begin.mutate(undefined, {
      onSuccess: () => router.replace("/dashboard"),
    });
  }

  if (content.isError) {
    return <ContentError onRetry={() => void content.refetch()} />;
  }

  if (!content.data) {
    return <WelcomeSkeleton name={name} />;
  }

  return (
    <main className="flex min-h-dvh w-full flex-col items-center overflow-hidden bg-background text-foreground">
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
          className="absolute inset-0 bg-linear-to-b from-black/50 via-black/20 to-black/70"
        />
        <div className="relative z-2 mx-6 w-[90%] max-w-160 rounded-2xl border border-white/10 bg-white/[0.08] px-8 py-12 text-center shadow-lifted backdrop-blur-xl md:px-13">
          <p className="mb-1 text-base font-medium uppercase tracking-wide text-background/70">
            Welcome to your first challenge,
          </p>
          <p className="mb-3 font-georgia text-5xl italic leading-normal text-accent">
            {name}!
          </p>
          <h1 className="mx-auto mb-4 max-w-[520px] text-fluid-xl font-bold leading-tight tracking-tighter text-background text-balance">
            {content.data.title}
          </h1>
          <p className="mx-auto mb-7 max-w-[480px] text-lg leading-loose text-background/70">
            This challenge is broken down into daily tasks designed to help you
            see results!
          </p>
          <BeginButton isPending={begin.isPending} onClick={handleBegin}>
            Get Started
          </BeginButton>
          {begin.isError ? <BeginError /> : null}
        </div>
      </section>

      <WelcomeContent
        isPending={begin.isPending}
        onBegin={handleBegin}
        programme={content.data}
      />
    </main>
  );
}

function WelcomeContent({
  isPending,
  onBegin,
  programme,
}: {
  isPending: boolean;
  onBegin: () => void;
  programme: Programme;
}) {
  return (
    <div className="mt-20">
      <section className="mx-6 mb-12 w-[calc(100%-3rem)] max-w-[1000px] rounded-4xl bg-surface-raised px-12 py-12 shadow-raised max-md:px-7 max-md:py-9">
        <div className="grid grid-cols-[1fr_1px_1fr_1px_1fr] items-stretch gap-8 max-md:grid-cols-1 max-md:gap-7">
          <OverviewItem
            body={programme.description}
            icon={<Clock3 />}
            title="Purpose:"
          />
          <div className="bg-border max-md:hidden" />
          <OverviewItem
            body={`${programme.durationDays} days, ${programme.durationDays} small wins.`}
            icon={<Clock3 />}
            title="Duration:"
          />
          <div className="bg-border max-md:hidden" />
          <OverviewItem
            body="Each day unlocks a bite-sized challenge, tutorial, and tip to help you improve and post consistently."
            icon={<CheckSquare />}
            title="Format:"
          />
        </div>
      </section>

      <section className="mx-6 mb-16 grid w-[calc(100%-3rem)] max-w-[1000px] grid-cols-[0.6fr_1fr] items-start gap-12 max-md:grid-cols-1 max-md:gap-8">
        <h2 className="font-georgia text-fluid-xl font-normal italic leading-tight text-foreground-soft">
          How it
          <br />
          works:
        </h2>
        <div className="flex flex-col gap-8">
          <HowItem title="Daily Challenge Flow:">
            <ol className="list-decimal space-y-1 pl-5">
              <li>Unlock today&apos;s challenge.</li>
              <li>Watch or read a short tutorial (1–2 min).</li>
              <li>Create and post using the prompt or tip.</li>
              <li>Mark complete to earn streak points or badges.</li>
            </ol>
          </HowItem>
          <HowItem title="Win Streaks & Rewards:">
            <p>
              Earn badges by completing each challenge. Build streak milestones
              and unlock rewards for consistency.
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
        <section className="mx-6 mb-16 grid w-[calc(100%-3rem)] max-w-[1000px] grid-cols-2 overflow-hidden rounded-2xl border border-border max-md:grid-cols-1">
          <div className="min-h-[300px] bg-immersive-bg">
            <iframe
              allow="fullscreen; picture-in-picture"
              allowFullScreen
              // The Vimeo player needs both flags to run; the pair is only a
              // sandbox escape when the frame shares our origin, and it doesn't.
              // oxlint-disable-next-line iframe-missing-sandbox
              sandbox="allow-scripts allow-same-origin allow-presentation"
              className="h-full min-h-[300px] w-full"
              src={`https://player.vimeo.com/video/${programme.founderVideo.vimeoId}`}
              title={programme.founderVideo.title ?? "Founder video"}
            />
          </div>
          <div className="flex min-h-[300px] items-center bg-accent p-12 max-sm:min-h-[240px] max-sm:p-8">
            <h2 className="text-fluid-md font-extrabold leading-heading text-background">
              Watch our
              <br />
              <em>breakdown</em>
              <br />
              video to get
              <br />
              started.
            </h2>
          </div>
        </section>
      ) : null}

      <section className="relative w-full max-w-[900px] px-6 py-15 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-80px] size-[500px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,var(--ds-accent-glow)_0%,transparent_70%)] max-md:size-[400px]"
        />
        <div className="relative z-[1]">
          <h2 className="mb-8 text-fluid-lg font-extrabold leading-snug tracking-tight text-foreground-soft">
            Track your daily tasks.
          </h2>
          <BeginButton isPending={isPending} onClick={onBegin}>
            View Here
          </BeginButton>
        </div>
      </section>
    </div>
  );
}

function OverviewItem({
  body,
  icon,
  title,
}: {
  body: string;
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <article className="text-center">
      <div className="mx-auto mb-4 flex size-10 items-center justify-center rounded-full border-2 border-border text-muted [&_svg]:size-[18px]">
        {icon}
      </div>
      <h2 className="mb-2 text-base font-bold text-foreground-soft">
        {title}
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {body}
      </p>
    </article>
  );
}

function HowItem({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  return (
    <article>
      <h3 className="mb-2 text-base font-bold text-foreground-soft">
        {title}
      </h3>
      <div className="text-base leading-loose text-muted-foreground">
        {children}
      </div>
    </article>
  );
}

function BeginButton({
  children,
  isPending,
  onClick,
}: {
  children: React.ReactNode;
  isPending: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      className="min-h-0 px-12 py-4 text-lg"
      disabled={isPending}
      onClick={onClick}
      variant="accent"
    >
      {isPending ? <Spinner data-icon="inline-start" /> : null}
      {children}
    </Button>
  );
}

function BeginError() {
  return (
    <p className="mt-4 text-center text-sm text-destructive">
      Couldn&apos;t begin the programme. Please try again.
    </p>
  );
}

function WelcomeSkeleton({ name }: { name: string }) {
  return (
    <main className="flex min-h-dvh w-full animate-pulse flex-col items-center overflow-hidden bg-background">
      <section className="flex min-h-[85vh] w-full items-center justify-center bg-immersive-surface px-6">
        <div className="mx-6 w-[90%] max-w-[640px] rounded-2xl border border-white/10 bg-white/[0.05] px-8 py-12 text-center">
          <p className="text-base text-background/50">
            Welcome to your first challenge,
          </p>
          <p className="mb-3 font-georgia text-5xl italic text-accent">
            {name}!
          </p>
          <div className="mx-auto mb-4 h-16 w-full max-w-[420px] rounded-4xl bg-white/10" />
          <div className="mx-auto mb-7 h-6 w-full max-w-[360px] rounded-2xl bg-white/10" />
          <div className="mx-auto h-14 w-40 rounded-full bg-white/10" />
        </div>
      </section>
      <div className="my-12 grid w-full max-w-[1000px] grid-cols-3 gap-8 rounded-4xl bg-surface p-12 max-md:grid-cols-1">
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
      <div className="flex w-full max-w-[560px] flex-col items-center gap-4 rounded-2xl bg-surface p-10 text-center">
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
