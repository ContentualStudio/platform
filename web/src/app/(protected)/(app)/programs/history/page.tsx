import { Suspense } from "react";
import { ProgrammeHistoryView } from "@/components/programs/programme-history-view";
import { ProgrammeHistorySkeleton } from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { getProgrammeHistoryServer } from "@/lib/server-programme-history";
import { loadStageContext } from "@/lib/stage-gate";

export default function ProgrammeHistoryPage() {
  return (
    <RetryBoundary
      description="We couldn't load your programme history. Please try again."
      title="Something went wrong"
    >
      <Suspense fallback={<ProgrammeHistorySkeleton />}>
        <ProgrammeHistoryContent />
      </Suspense>
    </RetryBoundary>
  );
}

async function ProgrammeHistoryContent() {
  const [history, { profile }] = await Promise.all([
    getProgrammeHistoryServer(),
    loadStageContext(),
  ]);

  return (
    <ProgrammeHistoryView
      history={history}
      timezone={profile.stage1.timezone || null}
    />
  );
}
