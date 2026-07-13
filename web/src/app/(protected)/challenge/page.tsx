import { redirect } from "next/navigation";
import { loadStageContext } from "@/lib/stage-gate";

// Day 1 / task content lives behind the Welcome Page gate: task access is only
// unlocked once "Begin Programme" has been tapped.
export default async function ChallengePage() {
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
