import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageSkeleton } from "@/components/dashboard/shell-skeletons";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { loadStageContext } from "@/lib/stage-gate";

// Day 1 / task content lives behind the Welcome Page gate: task access is only
// unlocked once "Begin Programme" has been tapped.
export default function ChallengePage() {
  return (
    <RetryBoundary description="We couldn't load your challenge. Please try again.">
      <Suspense fallback={<PageSkeleton />}>
        <ChallengeContent />
      </Suspense>
    </RetryBoundary>
  );
}

async function ChallengeContent() {
  const { setup } = await loadStageContext();

  if (!setup?.assignedProgramme) {
    redirect("/challenge-setup");
  }

  if (!setup.programmeStarted) {
    redirect("/challenge-setup/welcome");
  }

  // Programme begun — task surface is built in [Programmes & Tasks].
  return <div />;
}
