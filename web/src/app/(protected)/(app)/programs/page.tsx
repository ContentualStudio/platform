import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageSkeleton } from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import {
  ProgramsView,
  type ProgramsTab,
} from "@/components/programs/programs-view";
import { deriveChallengeProgress } from "@/lib/challenge-progress";
import { getDashboardRenderTime } from "@/lib/dashboard-render-time";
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
  const { profile, setup } = await loadStageContext();
  const params = (await searchParams) as Record<
    string,
    string | string[] | undefined
  >;
  const programme = setup?.assignedProgramme ?? null;

  if (!programme) {
    redirect("/challenge-setup");
  }

  if (!setup?.programmeStarted) {
    redirect("/challenge-setup/welcome");
  }

  const progress = deriveChallengeProgress({
    day1ScheduledFor: setup.day1ScheduledFor,
    durationDays: programme.durationDays,
    timezone: profile.stage1.timezone,
    now: await getDashboardRenderTime(),
  });

  if (!progress) {
    redirect("/challenge-setup");
  }

  const tasks = await getProgrammeTasksServer();

  return (
    <ProgramsView
      initialTab={parseTab(params.tab)}
      programme={programme}
      progress={progress}
      tasks={tasks}
    />
  );
}

function parseTab(value: string | string[] | undefined): ProgramsTab {
  const tab = Array.isArray(value) ? value[0] : value;

  if (tab === "tasks" || tab === "achievements") {
    return tab;
  }

  return "overview";
}
