import { Suspense } from "react";
import { AlignJustify, Clock } from "lucide-react";
import Link from "next/link";
import { DailyCockpitDashboard } from "@/components/dashboard/daily-cockpit-dashboard";
import { DashboardArrivalFade } from "@/components/dashboard/dashboard-arrival-fade";
import { ProgrammeSuggestionCta } from "@/components/dashboard/programme-suggestion-cta";
import { DashboardSkeleton } from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { Button } from "@/components/ui/button";
import { deriveChallengeProgress } from "@/lib/challenge-progress";
import { getDashboardRenderTime } from "@/lib/dashboard-render-time";
import { getCurrentProgrammeServer } from "@/lib/server-current-programme";
import { getProgrammeSuggestionServer } from "@/lib/server-programme-suggestion";
import {
  getProgrammeTaskProgressServer,
  getProgrammeTasksServer,
} from "@/lib/server-programme-tasks";
import { loadStageContext } from "@/lib/stage-gate";

// The page itself renders synchronously so it prerenders into the shell; the
// profile/setup read happens one level down, behind Suspense.
export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <RetryBoundary
      description="We couldn't load your challenge. Please try again."
      title="Something went wrong"
    >
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </RetryBoundary>
  );
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  // Started before the early return so the current-programme read overlaps
  // the profile fetch rather than queueing behind it — it is the dashboard's
  // critical path. The welcome-video branch below never awaits it.
  const currentProgramme = getCurrentProgrammeServer();
  const [{ profile }, params] = await Promise.all([
    loadStageContext(),
    searchParams as Promise<Record<string, string | string[] | undefined>>,
  ]);

  // The welcome video always hands a new user to the calm first-use dashboard.
  // Normal Home navigation drops the query and resumes data-driven rendering.
  if (params.view === "empty") {
    return (
      <>
        <FirstChallengePrompt />
        {params.arrival === "welcome" ? <DashboardArrivalFade /> : null}
      </>
    );
  }

  // The programme under way, not the one the questionnaire assigned. For a
  // first programme these are the same; from the second onward they diverge,
  // and a user who has finished one has no current programme at all.
  const current = await currentProgramme;
  const progress = current
    ? deriveChallengeProgress({
        day1ScheduledFor: current.day1ScheduledFor,
        durationDays: current.durationDays,
        timezone: profile.stage1.timezone,
        now: await getDashboardRenderTime(),
      })
    : null;

  // Home shows the running challenge once a programme is under way, and the
  // first-challenge prompt otherwise (mirrors showHome()/showDashboard() in the
  // design export).
  if (current && progress) {
    const [tasks, taskProgress] = await Promise.all([
      getProgrammeTasksServer(),
      getProgrammeTaskProgressServer(),
    ]);

    return (
      <>
        <ProgrammeSuggestionSlot />
        <DailyCockpitDashboard
          programmeDescription={current.programme.description}
          programmeTitle={current.programme.title}
          progress={progress}
          taskProgress={taskProgress}
          tasks={tasks}
          timezone={profile.stage1.timezone}
        />
      </>
    );
  }

  return (
    <>
      <ProgrammeSuggestionSlot />
      <FirstChallengePrompt />
    </>
  );
}

// Its own Suspense with no fallback: the dashboard renders without waiting on
// the suggestion, and the CTA appears once it resolves. The read never throws,
// so a failure simply leaves the slot empty.
function ProgrammeSuggestionSlot() {
  return (
    <Suspense fallback={null}>
      <ProgrammeSuggestion />
    </Suspense>
  );
}

async function ProgrammeSuggestion() {
  const suggestion = await getProgrammeSuggestionServer();

  return suggestion ? (
    <ProgrammeSuggestionCta key={suggestion.id} suggestion={suggestion} />
  ) : null;
}

function FirstChallengePrompt() {
  return (
    <main className="w-full">
      <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-[1.2fr_0.8fr]">
        <div className="flex min-h-[280px] flex-col items-start justify-between gap-6 rounded-2xl bg-accent p-6 text-accent-foreground min-[560px]:flex-row min-[560px]:items-center md:p-15">
          <div>
            <h2 className="text-fluid-md font-black leading-snug tracking-tight">
              Start Your
              <br />
              First Challenge.
            </h2>
            <p className="mt-2 text-base text-accent-foreground/85">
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

        <div className="flex min-h-[280px] flex-col items-start justify-between gap-6 rounded-2xl bg-surface p-6 min-[560px]:flex-row min-[560px]:items-center md:p-15">
          <div>
            <h2 className="text-fluid-sm font-black leading-snug tracking-tight text-foreground">
              View Your
              <br />
              <span className="text-accent">Insights.</span>
            </h2>
            <p className="mt-2 text-base text-muted-foreground">
              Set up your social accounts to activate analytics.
            </p>
          </div>
          <Button className="shrink-0" variant="default">
            Connect Accounts
          </Button>
        </div>
      </div>

      <h2 className="mb-3 text-3xl font-extrabold tracking-tight text-foreground">
        Browse Popular Challenges
      </h2>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
        {[
          { title: "The Jump Start", days: "15 Day", level: "Beginner" },
          { title: "The Foundation", days: "30 Day", level: "Intermediate" },
          { title: "The Growth", days: "30 Day", level: "Advanced" },
        ].map((challenge) => (
          <div
            className="flex min-h-[260px] flex-col rounded-2xl bg-surface p-6 text-center"
            key={challenge.title}
          >
            <div className="flex w-full items-center justify-between text-sm font-semibold text-muted-foreground">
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
              <p className="text-4xl font-semibold leading-tight tracking-tight text-foreground">
                {challenge.title}
              </p>
              <p className="mb-4 font-georgia text-3xl italic leading-none text-muted-foreground">
                Challenge
              </p>
              <Button
                className="bg-border text-foreground hover:opacity-80"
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
