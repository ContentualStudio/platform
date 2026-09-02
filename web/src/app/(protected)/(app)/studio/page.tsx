import { Suspense } from "react";
import { PageSkeleton } from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { StudioView } from "@/components/studio/studio-view";
import { getProgrammeTasksServer } from "@/lib/server-programme-tasks";
import { getStudioLessonsServer } from "@/lib/server-studio-lessons";
import { loadStageContext } from "@/lib/stage-gate";

export default function StudioPage() {
  return (
    <RetryBoundary description="We couldn't load Studio. Please try again.">
      <Suspense fallback={<PageSkeleton />}>
        <StudioContent />
      </Suspense>
    </RetryBoundary>
  );
}

async function StudioContent() {
  const [{ setup }, lessons, tasks] = await Promise.all([
    loadStageContext(),
    getStudioLessonsServer(),
    getProgrammeTasksServer(),
  ]);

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

  return (
    <StudioView
      lessons={lessons}
      programmeTitle={setup?.assignedProgramme?.title ?? null}
      recommendedLessonIds={recommendedLessonIds}
    />
  );
}
