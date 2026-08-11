"use client";

import Link from "next/link";
import { UserMenu } from "@/components/dashboard/user-menu";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { NotificationsSettings } from "@/components/settings/notifications-settings";
import {
  AccountSettings,
  JourneySettings,
  LinkedAccountsSettings,
} from "@/components/settings/settings-placeholders";
import {
  settingsSections,
  type SettingsSection,
} from "@/lib/settings";
import { cn } from "@/lib/utils";
import type { ChallengeSetupStatus } from "@/schemas/challenge-setup.schema";
import type { NotificationPreferencesResponse } from "@/schemas/notifications.schema";
import type { ProfileResponse } from "@/schemas/onboarding.schema";

export function SettingsShell({
  notifications,
  profile,
  section,
  setup,
}: {
  profile: ProfileResponse;
  section: SettingsSection;
  setup: ChallengeSetupStatus | null;
  notifications: NotificationPreferencesResponse | null;
}) {
  const displayName = profile.stage1.name || profile.user.name;

  return (
    <main
      className={cn(
        "w-full pb-12",
        section === "profile" && "[&_:focus-visible]:outline-foreground",
      )}
    >
      <header className="mb-6 flex items-start justify-between gap-5">
        <div>
          <p className="text-sm font-medium text-muted">Settings</p>
          <h1 className="text-[32px] font-extrabold leading-tight tracking-tight text-foreground">
            Profile
          </h1>
        </div>
        <UserMenu image={profile.user.image} name={displayName} />
      </header>

      <nav
        aria-label="Settings sections"
        className="-mx-1 mb-8 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex min-w-max border-b-2 border-border">
          {settingsSections.map((item, index) => {
            const active = item.slug === section;

            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative px-3.5 py-2.5 text-[13px] font-semibold text-muted transition-colors duration-150 hover:text-foreground sm:px-5 sm:text-sm",
                  index === 0 && "pl-0 sm:pl-0",
                  active &&
                    "text-foreground after:absolute after:-bottom-0.5 after:left-3.5 after:right-3.5 after:h-0.5 after:bg-accent sm:after:left-5 sm:after:right-5",
                  active && item.slug === "profile" && "after:bg-foreground",
                  index === 0 && active && "after:left-0 sm:after:left-0",
                )}
                href={`/settings/${item.slug}`}
                key={item.slug}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="motion-safe:animate-[auth-fade-slide-in_200ms_ease]">
        {section === "profile" ? <ProfileSettingsForm profile={profile} /> : null}
        {section === "linked" ? <LinkedAccountsSettings setup={setup} /> : null}
        {section === "journey" ? <JourneySettings setup={setup} /> : null}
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
