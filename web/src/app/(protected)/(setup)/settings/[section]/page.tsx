import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { SettingsContentSkeleton } from "@/components/settings/settings-content-skeleton";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { SettingsSectionPanel } from "@/components/settings/settings-shell";
import { getAnalyticsSnapshotServer } from "@/lib/server-analytics-snapshot";
import { getChallengeSetupServer } from "@/lib/server-challenge-setup";
import { getNotificationPreferencesServer } from "@/lib/server-notifications";
import { getInstagramConnectionServer } from "@/lib/server-instagram-connection";
import { getProfileServer } from "@/lib/server-profile";
import { parseSettingsSection } from "@/lib/settings";

// `params` is awaited below the boundary, not at the top, so the route still
// prerenders a shell for sections that were never built ahead of time.
export default function SettingsSectionPage({ params }: PageProps<"/settings/[section]">) {
  return (
    <RetryBoundary description="We couldn't load your settings. Please try again.">
      <Suspense fallback={<SettingsContentSkeleton />}>
        <SettingsSectionContent params={params} />
      </Suspense>
    </RetryBoundary>
  );
}

async function SettingsSectionContent({
  params,
}: Pick<PageProps<"/settings/[section]">, "params">) {
  const { section: rawSection } = await params;
  const section = parseSettingsSection(rawSection);

  if (!section) {
    notFound();
  }

  const [profile, setup, notifications, analytics, connection] =
    await Promise.all([
      getProfileServer(),
      getChallengeSetupServer(),
      getNotificationPreferencesServer(),
      getAnalyticsSnapshotServer(),
      getInstagramConnectionServer(),
    ]);

  if (!profile) {
    redirect("/auth/sign");
  }

  return (
    <SettingsSectionPanel
      analytics={analytics}
      connection={connection}
      notifications={notifications}
      profile={profile}
      section={section}
      setup={setup}
    />
  );
}
