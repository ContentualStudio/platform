import { redirect } from "next/navigation";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { getProfileServer } from "@/lib/server-profile";

export default async function OnboardingPage() {
  const profile = await getProfileServer();

  if (!profile) {
    redirect("/auth/sign");
  }

  if (profile.onboardingCompleted) {
    redirect("/dashboard");
  }

  return <OnboardingFlow initialStage1={profile.stage1} />;
}
