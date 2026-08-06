import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getGoogleAuthErrorMessage } from "@/components/auth/auth-utils";
import { AuthFlow } from "@/components/auth/auth-flow";
import { AuthSkeleton } from "@/components/auth/auth-skeleton";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { getProfileServer } from "@/lib/server-profile";

// Sign-in is the app's cold-start entry point, so the card frame prerenders and
// only the session check plus the `?error=` read stream in.
export default function AuthSignPage({
  searchParams,
}: PageProps<"/auth/sign">) {
  return (
    <RetryBoundary
      description="We couldn't reach the server. Please try again."
      title="Sign-in unavailable"
    >
      <Suspense fallback={<AuthSkeleton />}>
        <AuthSignContent searchParams={searchParams} />
      </Suspense>
    </RetryBoundary>
  );
}

async function AuthSignContent({
  searchParams,
}: Pick<PageProps<"/auth/sign">, "searchParams">) {
  const profile = await getProfileServer();

  if (profile?.onboardingCompleted) {
    redirect("/dashboard");
  }

  if (profile) {
    redirect("/onboarding");
  }

  const params = await searchParams;

  return <AuthFlow initialAuthError={getGoogleAuthErrorMessage(params.error)} />;
}
