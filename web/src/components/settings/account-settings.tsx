"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  SettingsRow,
  SettingsSectionLabel,
} from "@/components/settings/settings-ui";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme/theme-provider";
import {
  ProfileServiceError,
  updateThemePreference,
} from "@/services/profile.service";

const compactPrimaryButtonClass =
  "min-h-0 rounded-full px-4 py-2 text-sm font-semibold";

const compactOutlineButtonClass =
  "min-h-0 rounded-full border-border px-4 py-2 text-sm font-semibold text-muted";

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
        <div className="flex gap-8 py-3 text-sm text-muted">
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
