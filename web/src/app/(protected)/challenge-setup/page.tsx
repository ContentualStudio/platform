import { redirect } from "next/navigation";
import { ChallengeSetupExperience } from "@/components/challenge-setup/challenge-setup-experience";
import { emptyChallengeSetupStatus } from "@/schemas/challenge-setup.schema";
import { loadStageContext } from "@/lib/stage-gate";

export default async function ChallengeSetupPage() {
  const { profile, setup } = await loadStageContext();

  // Already begun -> the gate is closed; go straight to the dashboard.
  if (setup?.programmeStarted) {
    redirect("/dashboard");
  }

  // Questionnaire already finished (matched, not yet begun) -> jump to the
  // Welcome Page rather than re-asking the questions.
  if (setup?.setupCompleted) {
    redirect("/challenge-setup/welcome");
  }

  return (
    <ChallengeSetupExperience
      initialStatus={setup ?? emptyChallengeSetupStatus}
      name={profile.stage1.name}
    />
  );
}
