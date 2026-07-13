"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { ChallengeSetupStatus } from "@/schemas/challenge-setup.schema";
import { COMPLETION_LOADING_DURATION_MS } from "./flow-navigation";
import { ChallengeSetupFlow } from "./challenge-setup-flow";
import { LoadingScreen } from "./loading-screen";

interface ChallengeSetupExperienceProps {
  initialStatus: ChallengeSetupStatus;
  name: string;
}

export function ChallengeSetupExperience({
  initialStatus,
  name,
}: ChallengeSetupExperienceProps) {
  const router = useRouter();
  const [showCompletionLoading, setShowCompletionLoading] =
    React.useState(false);

  React.useEffect(() => {
    if (!showCompletionLoading) {
      return;
    }

    const timer = window.setTimeout(() => {
      router.replace("/challenge-setup/welcome");
    }, COMPLETION_LOADING_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [router, showCompletionLoading]);

  if (showCompletionLoading) {
    return <LoadingScreen name={name} />;
  }

  return (
    <ChallengeSetupFlow
      initialStatus={initialStatus}
      onComplete={() => setShowCompletionLoading(true)}
    />
  );
}
