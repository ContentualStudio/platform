import { redirect } from "next/navigation";
import { getGoogleAuthErrorMessage } from "@/components/auth/auth-utils";
import { AuthFlow } from "@/components/auth/auth-flow";
import { getProfileServer } from "@/lib/server-profile";

export default async function AuthSignPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const profile = await getProfileServer();

  if (profile?.onboardingCompleted) {
    redirect("/dashboard");
  }

  if (profile) {
    redirect("/onboarding");
  }

  const params = await searchParams;

  return (
    <AuthFlow
      initialAuthError={getGoogleAuthErrorMessage(params.error)}
    />
  );
}
