import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageSkeleton } from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { ProgramsView } from "@/components/programs/programs-view";
import { deriveChallengeProgress } from "@/lib/challenge-progress";
import { getDashboardRenderTime } from "@/lib/dashboard-render-time";
import { parseProgramsTab } from "@/lib/programs";
import { getCurrentProgrammeServer } from "@/lib/server-current-programme";
import { getProgrammeTasksServer } from "@/lib/server-programme-tasks";
import { loadStageContext } from "@/lib/stage-gate";

export default function ProgramsPage({
  searchParams,
}: PageProps<"/programs">) {
  return (
    <RetryBoundary description="We couldn't load your program. Please try again.">
      <Suspense fallback={<PageSkeleton />}>
        <ProgramsContent searchParams={searchParams} />
      </Suspense>
    </RetryBoundary>
  );
}

async function ProgramsContent({
  searchParams,
}: {
  searchParams: PageProps<"/programs">["searchParams"];
}) {
  // All three are independent — the api resolves the enrolment itself for
  // tasks — so they go together rather than in three serial round trips.
  const [{ profile, setup }, current, tasks, params] = await Promise.all([
    loadStageContext(),
    getCurrentProgrammeServer(),
    getProgrammeTasksServer(),
    searchParams as Promise<Record<string, string | string[] | undefined>>,
  ]);
  if (!current) {
    // No journey under way: either nothing assigned yet, or one finished and
    // no new one started. The setup record says which prompt to show.
    redirect(
      setup?.programmeStarted
        ? "/programs/available"
        : setup?.assignedProgramme
          ? "/challenge-setup/welcome"
          : "/challenge-setup",
    );
  }

  const progress = deriveChallengeProgress({
    day1ScheduledFor: current.day1ScheduledFor,
    durationDays: current.durationDays,
    timezone: profile.stage1.timezone,
    now: await getDashboardRenderTime(),
  });

  if (!progress) {
    redirect("/challenge-setup");
  }

  return (
    <ProgramsView
      initialTab={parseProgramsTab(params.tab)}
      programme={current.programme}
      progress={progress}
      tasks={tasks}
    />
  );
}
