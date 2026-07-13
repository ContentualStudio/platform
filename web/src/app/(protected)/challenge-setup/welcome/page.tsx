import { redirect } from "next/navigation";
import { WelcomePage } from "@/components/programme/welcome-page";
import { loadStageContext } from "@/lib/stage-gate";

export default async function ProgrammeWelcomePage() {
  const { profile, setup } = await loadStageContext();

  // No assignment yet -> send them through the questionnaire first.
  if (!setup?.assignedProgramme) {
    redirect("/challenge-setup");
  }

  // One-time gate: once the programme has begun, revisiting forwards to the
  // dashboard — the gate never re-shows and the programme never re-starts.
  if (setup.programmeStarted) {
    redirect("/dashboard");
  }

  return <WelcomePage name={profile.stage1.name} />;
}
