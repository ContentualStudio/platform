"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserAvatar } from "@/components/dashboard/user-avatar";
import {
  SettingsRow,
  SettingsSectionLabel,
  SettingsStatusBadge,
} from "@/components/settings/settings-ui";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme/theme-provider";
import { deriveChallengeProgress } from "@/lib/challenge-progress";
import type { ChallengeSetupStatus } from "@/schemas/challenge-setup.schema";
import type { ProfileResponse } from "@/schemas/onboarding.schema";
import {
  ProfileServiceError,
  updateThemePreference,
} from "@/services/profile.service";

const compactPrimaryButtonClass =
  "min-h-0 rounded-full px-4 py-2 text-[13px] font-semibold";

const compactOutlineButtonClass =
  "min-h-0 rounded-full border-border px-4 py-2 text-[13px] font-semibold text-muted";

function JourneyMetric({ label }: { label: string }) {
  return (
    <div>
      <div className="text-[28px] font-extrabold leading-none tracking-[-0.02em] text-foreground">
        —
      </div>
      <div className="mt-1 text-[13px] text-muted">{label}</div>
    </div>
  );
}

function PlatformMarks() {
  const platforms = ["YouTube", "Facebook", "Instagram", "LinkedIn"];

  return (
    <div aria-label="Focus platforms" className="flex flex-wrap gap-2">
      {platforms.map((platform) => (
        <span
          className="flex size-7 items-center justify-center rounded-full bg-control text-[11px] font-bold text-muted"
          key={platform}
          title={platform}
        >
          {platform.charAt(0).toUpperCase()}
        </span>
      ))}
    </div>
  );
}

function ProgressRing({
  percent,
  unavailable,
}: {
  percent: number;
  unavailable: boolean;
}) {
  return (
    <div
      aria-label={unavailable ? "Progress unavailable" : `${percent}% complete`}
      className="flex size-[88px] shrink-0 items-center justify-center rounded-full"
      role="img"
      style={{
        background: `conic-gradient(var(--ds-accent) 0% ${percent}%, var(--ds-border) ${percent}% 100%)`,
      }}
    >
      <div className="flex size-16 items-center justify-center rounded-full bg-background">
        <span className="text-lg font-extrabold text-foreground">
          {unavailable ? "—" : `${percent}%`}
        </span>
      </div>
    </div>
  );
}

export function LinkedAccountsSettings({
  setup,
}: {
  setup: ChallengeSetupStatus | null;
}) {
  const connected = setup?.answers.instagramConnected === true;

  return (
    <section className="w-full">
      <SettingsSectionLabel>Connected Platforms</SettingsSectionLabel>
      <SettingsRow
        action={
          connected ? (
            <SettingsStatusBadge variant="connected">
              Connected
            </SettingsStatusBadge>
          ) : (
            <Button
              asChild
              className={compactOutlineButtonClass}
              size="sm"
              variant="outline"
            >
              <Link href="/platforms">Connect</Link>
            </Button>
          )
        }
        description={
          connected
            ? "@james.creates · Last sync 2h ago"
            : "Connect Instagram to unlock follower insights and analytics."
        }
        title="Instagram"
      />
      {(["YouTube", "TikTok", "LinkedIn"] as const).map((platform) => (
        <SettingsRow
          action={<SettingsStatusBadge>Coming soon</SettingsStatusBadge>}
          description="Coming soon"
          key={platform}
          title={platform}
        />
      ))}
    </section>
  );
}

export function JourneySettings({
  profile,
  setup,
}: {
  profile: ProfileResponse;
  setup: ChallengeSetupStatus | null;
}) {
  const programme = setup?.assignedProgramme;
  const progress = deriveChallengeProgress({
    day1ScheduledFor: setup?.day1ScheduledFor ?? null,
    durationDays: programme?.durationDays,
    timezone: profile.stage1.timezone,
  });
  const progressPercent = progress?.progressPercent ?? 0;
  const progressUnavailable = !programme;
  const progressDescription = progress
    ? `${progress.currentDay} of ${progress.totalDays} days completed`
    : "7 of 15 days completed";
  const displayName = profile.stage1.name || profile.user.name;
  const region = profile.stage1.region || "Region not set";

  return (
    <div className="w-full">
      <section aria-labelledby="journey-profile-title" className="mb-8">
        <div className="flex flex-wrap items-start gap-5">
          <UserAvatar
            className="size-[72px] bg-[linear-gradient(135deg,#f95616,#ff7b3d)] text-white"
            fallback="icon"
            image={profile.user.image}
            name={displayName}
          />
          <div className="min-w-[180px] flex-1">
            <h2
              className="text-2xl font-bold tracking-[-0.02em] text-foreground"
              id="journey-profile-title"
            >
              {displayName}
            </h2>
            <p className="mt-0.5 text-sm text-muted">{region}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                className={compactOutlineButtonClass}
                disabled
                size="sm"
                type="button"
                variant="outline"
              >
                Share
              </Button>
              <Button
                asChild
                className={compactOutlineButtonClass}
                size="sm"
                type="button"
                variant="outline"
              >
                <Link href="/settings/profile">Settings</Link>
              </Button>
            </div>
          </div>
          <div className="flex gap-6 pt-1 sm:ml-auto">
            <JourneyMetric label="Following" />
            <JourneyMetric label="Followers" />
          </div>
        </div>
        <div className="mt-4 pl-[92px]">
          <PlatformMarks />
        </div>
      </section>

      <section className="mb-8" aria-label="Journey progress overview">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[22px] bg-surface p-6">
            <h2 className="mb-4 text-base font-bold text-foreground">
              Top Performance
            </h2>
            <div className="flex flex-col gap-4">
              {[
                ["Win Streaks", "—", "80%"],
                ["Challenges Completed", "—", "53%"],
                ["Top Posts", "—", "65%"],
              ].map(([label, value, width]) => (
                <div key={label}>
                  <div className="mb-1.5 flex items-center justify-between gap-4 text-[13px]">
                    <span className="font-semibold text-foreground">
                      {label}
                    </span>
                    <span className="font-bold text-foreground">{value}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-5 rounded-[22px] bg-surface p-6">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-foreground">
                {programme?.title ?? "15 Day Jumpstart"}
              </h2>
              <p className="mt-1 text-[13px] leading-5 text-muted">
                {progressDescription}
              </p>
            </div>
            <ProgressRing
              percent={progressPercent}
              unavailable={progressUnavailable && !progress}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="challenge-history-title">
        <div className="mb-4">
          <h2
            className="text-xl font-bold tracking-[-0.02em] text-foreground"
            id="challenge-history-title"
          >
            Challenge History
          </h2>
        </div>
        <div className="flex min-h-[120px] items-center justify-center rounded-[22px] bg-surface p-6 text-center">
          <span className="text-sm text-muted">
            Timeline, activity feed, or table view coming soon
          </span>
        </div>
      </section>
    </div>
  );
}

export function AccountSettings({
  savedTheme,
}: {
  savedTheme: "light" | "dark" | "system";
}) {
  const router = useRouter();
  const { preference, setPreference } = useTheme();
  const [savingTheme, setSavingTheme] = React.useState(false);
  const [themeError, setThemeError] = React.useState("");

  async function saveTheme(theme: "light" | "dark" | "system") {
    if (savingTheme || theme === preference) {
      return;
    }

    setPreference(theme);
    setSavingTheme(true);
    setThemeError("");

    try {
      const response = await updateThemePreference({ theme });
      setPreference(response.preferences.theme);
      router.refresh();
    } catch (error) {
      setPreference(savedTheme);
      setThemeError(
        error instanceof ProfileServiceError
          ? error.message
          : "We couldn't save your theme preference. Try again.",
      );
    } finally {
      setSavingTheme(false);
    }
  }

  return (
    <div className="w-full">
      <section className="mb-9">
        <SettingsSectionLabel>Subscription</SettingsSectionLabel>
        <SettingsRow
          action={
            <Button className={compactPrimaryButtonClass} disabled size="sm">
              Upgrade
            </Button>
          }
          description="Basic analytics and weekly growth tracking"
          title="Free Plan"
        />
      </section>

      <section className="mb-9">
        <SettingsSectionLabel>Referral</SettingsSectionLabel>
        <SettingsRow
          action={
            <Button
              className={compactOutlineButtonClass}
              disabled
              size="sm"
              variant="outline"
            >
              Copy
            </Button>
          }
          description="cee.app/r/james-creates"
          title="Your referral link"
        />
        <div className="flex gap-8 py-3 text-[13px] text-muted">
          <span>2 referred</span>
          <span>1 converted</span>
          <span>50 XP rewarded</span>
        </div>
      </section>

      <section className="mb-9">
        <SettingsSectionLabel>Appearance</SettingsSectionLabel>
        <SettingsRow
          action={
            <Button
              className={compactOutlineButtonClass}
              disabled={savingTheme}
              onClick={() =>
                void saveTheme(preference === "dark" ? "light" : "dark")
              }
              size="sm"
              variant="outline"
            >
              Toggle theme
            </Button>
          }
          description="Light / Dark / Follow system"
          title="Theme"
        />
        {themeError ? (
          <p className="mt-2 text-sm font-medium text-destructive" role="alert">
            {themeError}
          </p>
        ) : null}
      </section>

      <section>
        <SettingsSectionLabel>Data &amp; Privacy</SettingsSectionLabel>
        <SettingsRow
          action={<ChevronRight className="size-4 text-muted opacity-40" />}
          description="Download all your activity and profile data"
          title="Export my data"
        />
        <SettingsRow
          action={
            <ChevronRight className="size-4 text-destructive opacity-50" />
          }
          description="Permanently remove your data within 30 days"
          title="Delete my account"
          type="delete"
        />
      </section>
    </div>
  );
}
