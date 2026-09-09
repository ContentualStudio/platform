import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageSkeleton } from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { StudioView } from "@/components/studio/studio-view";
import { deriveChallengeProgress } from "@/lib/challenge-progress";
import { getDashboardRenderTime } from "@/lib/dashboard-render-time";
import { getCurrentProgrammeServer } from "@/lib/server-current-programme";
import { getProgrammeTasksServer } from "@/lib/server-programme-tasks";
import { getStudioLessonsServer } from "@/lib/server-studio-lessons";
import { loadStageContext } from "@/lib/stage-gate";

export default function StudioPage({ searchParams }: PageProps<"/studio">) {
  return (
    <RetryBoundary description="We couldn't load Studio. Please try again.">
      <Suspense fallback={<PageSkeleton />}>
        <StudioContent searchParams={searchParams} />
      </Suspense>
    </RetryBoundary>
  );
}

async function StudioContent({
  searchParams,
}: {
  searchParams: PageProps<"/studio">["searchParams"];
}) {
  const [{ profile, setup }, lessons, tasks, current, params] = await Promise.all([
    loadStageContext(),
    getStudioLessonsServer(),
    getProgrammeTasksServer(),
    getCurrentProgrammeServer(),
    searchParams as Promise<Record<string, string | string[] | undefined>>,
  ]);

  const requestedLesson = params.lesson;
  const initialLessonId =
    typeof requestedLesson === "string" ? requestedLesson : null;

  const progress = current
    ? deriveChallengeProgress({
        day1ScheduledFor: current.day1ScheduledFor,
        durationDays: current.durationDays,
        timezone: profile.stage1.timezone,
        now: await getDashboardRenderTime(),
      })
    : null;

  // Assigned but never begun still belongs on the Welcome Page; between
  // programmes, Studio simply renders without a programme header.
  if (!current && setup?.assignedProgramme && !setup.programmeStarted) {
    redirect("/challenge-setup/welcome");
  }

  const recommendedLessonIds = [
    ...new Set(
      tasks
        .map((task) => {
          const lessonId = (task as Record<string, unknown>).lessonId;
          return typeof lessonId === "string" ? lessonId : null;
        })
        .filter((value): value is string => Boolean(value)),
    ),
  ];

  const platform =
    setup?.answers.primaryPlatform ??
    setup?.answers.platforms?.[0] ??
    profile.stage1.platforms?.[0] ??
    "Instagram";

  return (
    <StudioView
      currentDay={progress?.currentDay ?? 0}
      initialLessonId={initialLessonId}
      lessons={lessons}
      platformLabel={platform}
      programmeTitle={current?.programme.title ?? null}
      progressPercent={progress?.progressPercent ?? 0}
      recommendedLessonIds={recommendedLessonIds}
      totalDays={progress?.totalDays ?? current?.durationDays ?? 0}
    />
  );
}
