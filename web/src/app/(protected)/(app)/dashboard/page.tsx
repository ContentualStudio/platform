import { Suspense } from "react";
import { AlignJustify, Clock } from "lucide-react";
import Link from "next/link";
import { ActiveChallenge } from "@/components/dashboard/active-challenge";
import { DashboardAnalyticsSnapshot } from "@/components/dashboard/analytics-snapshot";
import { PageSkeleton } from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { Button } from "@/components/ui/button";
import { deriveChallengeProgress } from "@/lib/challenge-progress";
import { getDashboardRenderTime } from "@/lib/dashboard-render-time";
import { loadStageContext } from "@/lib/stage-gate";

// The page itself renders synchronously so it prerenders into the shell; the
// profile/setup read happens one level down, behind Suspense.
export default function DashboardPage() {
  return (
    <RetryBoundary
      description="We couldn't load your challenge. Please try again."
      title="Something went wrong"
    >
      <Suspense fallback={<PageSkeleton />}>
        <DashboardContent />
      </Suspense>
    </RetryBoundary>
  );
}

async function DashboardContent() {
  const { profile, setup } = await loadStageContext();

  const programme = setup?.assignedProgramme ?? null;
  const progress = setup?.programmeStarted
    ? deriveChallengeProgress({
        day1ScheduledFor: setup.day1ScheduledFor,
        durationDays: programme?.durationDays,
        timezone: profile.stage1.timezone,
        now: await getDashboardRenderTime(),
      })
    : null;

  // Home shows the running challenge once a programme is under way, and the
  // first-challenge prompt otherwise (mirrors showHome()/showDashboard() in the
  // design export).
  if (programme && progress) {
    return (
      <ActiveChallenge
        programmeDescription={programme.description}
        programmeTitle={programme.title}
        progress={progress}
        startsOnLabel={formatStartDate(
          setup?.day1ScheduledFor,
          profile.stage1.timezone,
        )}
      />
    );
  }

  return <FirstChallengePrompt />;
}

function formatStartDate(
  day1ScheduledFor: string | null | undefined,
  timezone: string | null,
): string {
  if (!day1ScheduledFor) {
    return "your start date";
  }

  const date = new Date(day1ScheduledFor);

  if (Number.isNaN(date.getTime())) {
    return "your start date";
  }

  try {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      timeZone: timezone ?? "UTC",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      timeZone: "UTC",
    }).format(date);
  }
}

function FirstChallengePrompt() {
  return (
    <main className="w-full">
      <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-[1.2fr_0.8fr]">
        <div className="flex min-h-[280px] flex-col items-start justify-between gap-6 rounded-[32px] bg-accent p-6 text-accent-foreground min-[560px]:flex-row min-[560px]:items-center md:p-[60px]">
          <div>
            <h2 className="text-[clamp(2rem,4vw,2.75rem)] font-black leading-[1.1] tracking-tight">
              Start Your
              <br />
              First Challenge.
            </h2>
            <p className="mt-2 text-[15px] text-accent-foreground/85">
              Let&apos;s help you get set up for your first creative challenge.
            </p>
          </div>
          <Button
            asChild
            className="shrink-0 bg-background text-foreground hover:opacity-90"
          >
            <Link href="/challenge-setup">Get Started</Link>
          </Button>
        </div>

        <div className="flex min-h-[280px] flex-col items-start justify-between gap-6 rounded-[32px] bg-surface p-6 min-[560px]:flex-row min-[560px]:items-center md:p-[60px]">
          <div>
            <h2 className="text-[clamp(1.75rem,3.5vw,2.25rem)] font-black leading-[1.1] tracking-tight text-foreground">
              View Your
              <br />
              <span className="text-accent">Insights.</span>
            </h2>
            <p className="mt-2 text-[15px] text-muted-foreground">
              Set up your social accounts to activate analytics.
            </p>
          </div>
          <Button className="shrink-0" variant="default">
            Connect Accounts
          </Button>
        </div>
      </div>

      <div className="mb-12">
        <DashboardAnalyticsSnapshot />
      </div>

      <h2 className="mb-3 text-[28px] font-extrabold tracking-tight text-foreground">
        Browse Popular Challenges
      </h2>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
        {[
          { title: "The Jump Start", days: "15 Day", level: "Beginner" },
          { title: "The Foundation", days: "30 Day", level: "Intermediate" },
          { title: "The Growth", days: "30 Day", level: "Advanced" },
        ].map((challenge) => (
          <div
            className="flex min-h-[260px] flex-col rounded-[32px] bg-surface p-6 text-center"
            key={challenge.title}
          >
            <div className="flex w-full items-center justify-between text-[13px] font-semibold text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock aria-hidden className="size-4 opacity-60" />
                {challenge.days}
              </span>
              <span className="flex items-center gap-1">
                <AlignJustify aria-hidden className="size-4 opacity-60" />
                {challenge.level}
              </span>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center">
              <p className="text-[36px] font-semibold leading-[1.05] tracking-tight text-foreground">
                {challenge.title}
              </p>
              <p className="mb-4 font-georgia text-[28px] italic leading-none text-muted-foreground">
                Challenge
              </p>
              <Button
                className="bg-[#e0e0e0] text-black hover:opacity-80"
                size="sm"
              >
                View Plan
              </Button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
