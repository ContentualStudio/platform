"use client";

import { UserMenu } from "@/components/dashboard/user-menu";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { NotificationsSettings } from "@/components/settings/notifications-settings";
import { AccountSettings } from "@/components/settings/account-settings";
import { JourneySettings } from "@/components/settings/journey-settings";
import { LinkedAccountsSettings } from "@/components/settings/linked-accounts-settings";
import { SettingsTabNav } from "@/components/settings/settings-ui";
import type { AnalyticsSnapshotResponse } from "@/lib/analytics-snapshot";
import type { InstagramConnectionResponse } from "@/lib/instagram-connection";
import type { SettingsSection } from "@/lib/settings";
import type { ChallengeSetupStatus } from "@/schemas/challenge-setup.schema";
import type { NotificationPreferencesResponse } from "@/schemas/notifications.schema";
import type { ProfileResponse } from "@/schemas/onboarding.schema";

export function SettingsShell({
  analytics,
  connection,
  notifications,
  profile,
  section,
  setup,
}: {
  analytics: AnalyticsSnapshotResponse | null;
  connection: InstagramConnectionResponse | null;
  profile: ProfileResponse;
  section: SettingsSection;
  setup: ChallengeSetupStatus | null;
  notifications: NotificationPreferencesResponse | null;
}) {
  const displayName = profile.stage1.name || profile.user.name;

  return (
    <main className="-m-2.5 w-[calc(100%+20px)] pb-12">
      <header className="mb-2 flex items-start justify-between gap-5">
        <div>
          <p className="text-sm font-medium text-muted">Settings</p>
          <h1 className="text-4xl font-extrabold leading-normal tracking-tight text-foreground">
            Profile
          </h1>
        </div>
        <UserMenu image={profile.user.image} name={displayName} />
      </header>

      <SettingsTabNav section={section} />

      <div className="motion-safe:animate-[auth-fade-slide-in_200ms_ease]">
        {section === "profile" ? <ProfileSettingsForm profile={profile} /> : null}
        {section === "linked" ? (
          <LinkedAccountsSettings
            analytics={analytics}
            connection={connection}
            setup={setup}
          />
        ) : null}
        {section === "journey" ? (
          <JourneySettings
            analytics={analytics}
            profile={profile}
            setup={setup}
          />
        ) : null}
        {section === "notifications" ? (
          <NotificationsSettings preferences={notifications} />
        ) : null}
        {section === "account" ? (
          <AccountSettings savedTheme={profile.preferences.theme} />
        ) : null}
      </div>
    </main>
  );
}
