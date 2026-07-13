"use client";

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
      <section className="relative w-full max-w-[900px] px-6 pb-[60px] pt-20 text-center max-md:pb-12 max-md:pt-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-100px] size-[600px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,90,31,0.12)_0%,rgba(255,180,100,0.06)_40%,transparent_70%)] max-md:size-[460px]"
        />
        <div className="relative z-[1]">
          <p className="mb-1 text-[15px] text-[var(--ds-muted-strong)]">
            Welcome to your first challenge,
          </p>
          <p className="mb-8 font-georgia text-[28px] text-[var(--ds-accent-hot)]">
            {name}!
          </p>
          <h1 className="mx-auto mb-5 max-w-[760px] text-[clamp(2.5rem,6vw,4rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-[var(--ds-fg-soft)] text-balance">
            {content.data.title}
          </h1>
          <p className="mx-auto mb-8 max-w-[550px] text-[17px] leading-6 text-[var(--ds-muted-strong)]">
            This challenge is broken down into daily tasks designed to help you
            see results.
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
    <>
      <section className="mx-6 mb-12 w-[calc(100%-3rem)] max-w-[1000px] rounded-[40px] bg-surface-raised px-12 py-12 shadow-raised max-md:px-7 max-md:py-9">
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
        <h2 className="font-georgia text-[clamp(3rem,7vw,4.5rem)] font-normal italic leading-[1.05] text-[var(--ds-fg-soft)]">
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
        <section className="mx-6 mb-16 grid w-[calc(100%-3rem)] max-w-[1000px] grid-cols-2 overflow-hidden rounded-[32px] border border-border max-md:grid-cols-1">
          <div className="min-h-[300px] bg-[#111]">
            <iframe
              allow="fullscreen; picture-in-picture"
              allowFullScreen
              className="h-full min-h-[300px] w-full"
              src={`https://player.vimeo.com/video/${programme.founderVideo.vimeoId}`}
              title={programme.founderVideo.title ?? "Founder video"}
            />
          </div>
          <div className="flex min-h-[300px] items-center bg-[var(--ds-accent-hot)] p-12 max-sm:min-h-[240px] max-sm:p-8">
            <h2 className="text-[clamp(1.75rem,4vw,2.5rem)] font-extrabold leading-[1.15] text-white">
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

      <section className="relative w-full max-w-[900px] px-6 py-[60px] text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-80px] size-[500px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,90,31,0.08)_0%,transparent_70%)] max-md:size-[400px]"
        />
        <div className="relative z-[1]">
          <h2 className="mb-8 text-[clamp(2.25rem,5vw,3.25rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--ds-fg-soft)]">
            Track your daily task.
          </h2>
          <BeginButton isPending={isPending} onClick={onBegin}>
            View Here
          </BeginButton>
        </div>
      </section>
    </>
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
      <h2 className="mb-2 text-[15px] font-bold text-[var(--ds-fg-soft)]">
        {title}
      </h2>
      <p className="text-sm leading-[1.5] text-[var(--ds-muted-strong)]">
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
      <h3 className="mb-2 text-base font-bold text-[var(--ds-fg-soft)]">
        {title}
      </h3>
      <div className="text-[15px] leading-[1.6] text-[var(--ds-muted-strong)]">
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
      className="min-h-0 px-12 py-4 text-[17px]"
      disabled={isPending}
      onClick={onClick}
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
    <main className="flex min-h-dvh w-full animate-pulse flex-col items-center px-6 py-20">
      <p className="text-[15px] text-muted">Welcome to your first challenge,</p>
      <p className="mb-8 font-pacifico text-[28px] text-accent">{name}!</p>
      <div className="mb-5 h-16 w-full max-w-[520px] rounded-2xl bg-surface" />
      <div className="mb-8 h-6 w-full max-w-[420px] rounded-lg bg-surface" />
      <div className="mb-12 h-14 w-40 rounded-full bg-surface" />
      <div className="grid w-full max-w-[1000px] grid-cols-3 gap-8 rounded-[40px] bg-surface p-12 max-md:grid-cols-1">
        {Array.from({ length: 3 }).map((_, index) => (
          <div className="h-28 rounded-2xl bg-background" key={index} />
        ))}
      </div>
    </main>
  );
}

function ContentError({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-background px-6">
      <div className="flex w-full max-w-[560px] flex-col items-center gap-4 rounded-[32px] bg-surface p-10 text-center">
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
