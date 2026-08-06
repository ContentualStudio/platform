import { redirect } from "next/navigation";
import { PersistedThemeSync } from "@/components/theme/persisted-theme-sync";
import { getProfileServer } from "@/lib/server-profile";

/**
 * Request-time half of the protected layout: bounces anonymous visitors to
 * sign-in and applies their stored theme. Renders no visible UI, so it can sit
 * behind a `null` Suspense fallback without leaving a hole in the shell.
 */
export async function ProfileGate() {
  const profile = await getProfileServer();

  if (!profile) {
    redirect("/auth/sign");
  }

  return <PersistedThemeSync theme={profile.preferences.theme} />;
}
