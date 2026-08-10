"use client";

import * as React from "react";
import {
  Check,
  ChevronRight,
  Clock3,
  Copy,
  LockKeyhole,
  Repeat2,
  Trophy,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme/theme-provider";
import type { ChallengeSetupStatus } from "@/schemas/challenge-setup.schema";
import type {
  NotificationPreference,
  NotificationPreferencesResponse,
} from "@/schemas/notifications.schema";
import {
  ProfileServiceError,
  updateThemePreference,
} from "@/services/profile.service";
import {
  fetchNotificationPreferences,
  NotificationsServiceError,
  updateNotificationPreference,
} from "@/services/notifications.service";
import { cn } from "@/lib/utils";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">
      {children}
    </h2>
  );
}

function Row({
  action,
  description,
  title,
}: {
  action: React.ReactNode;
  description: string;
  title: string;
}) {
  return (
    <div className="flex min-h-[70px] items-center justify-between gap-5 border-b border-border py-3 last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-[13px] leading-5 text-muted">{description}</p>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}

function StatusBadge({
  children,
  connected = false,
}: {
  children: React.ReactNode;
  connected?: boolean;
}) {
  return (
    <span
      className={cn(
        "rounded-full bg-control px-2.5 py-1 text-[11px] font-semibold text-muted",
        connected && "bg-success/10 text-success",
      )}
    >
      {children}
    </span>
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
      <SectionLabel>Connected Platforms</SectionLabel>
      <Row
        action={
          connected ? (
            <StatusBadge connected>Connected</StatusBadge>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link href="/platforms">Connect</Link>
            </Button>
          )
        }
        description={
          connected
            ? "Instagram is connected through your challenge setup."
            : "Connect Instagram to unlock analytics and account insights."
        }
        title="Instagram"
      />
      {(["YouTube", "TikTok", "LinkedIn"] as const).map((platform) => (
        <Row
          action={<StatusBadge>Coming soon</StatusBadge>}
          description="This connection is not available yet."
          key={platform}
          title={platform}
        />
      ))}
    </section>
  );
}

export function JourneySettings({
  setup,
}: {
  setup: ChallengeSetupStatus | null;
}) {
  const [view, setView] = React.useState<"active" | "completed">("active");
  const programme = setup?.assignedProgramme;
  const hasStarted = setup?.programmeStarted === true;

  return (
    <div className="w-full">
      <section className="mb-10">
        <SectionLabel>Challenge History</SectionLabel>
        <div className="mb-4 flex gap-2">
          <button
            aria-pressed={view === "active"}
            className={cn(
              "rounded-full bg-control px-4 py-1.5 text-[13px] font-semibold text-muted transition-colors",
              view === "active" && "bg-foreground text-background",
            )}
            onClick={() => setView("active")}
            type="button"
          >
            Active
          </button>
          <button
            aria-pressed={view === "completed"}
            className={cn(
              "rounded-full bg-control px-4 py-1.5 text-[13px] font-semibold text-muted transition-colors",
              view === "completed" && "bg-foreground text-background",
            )}
            onClick={() => setView("completed")}
            type="button"
          >
            Completed
          </button>
        </div>
        {view === "active" && programme ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-[20px] bg-control p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                {hasStarted ? "In progress" : "Ready to begin"}
              </p>
              <h3 className="mt-2 text-lg font-bold text-foreground">
                {programme.title}
              </h3>
              <p className="mt-1 text-[13px] text-muted">
                {programme.durationLabel} · {programme.level}
              </p>
              <div className="mt-4 h-1 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: hasStarted ? "6%" : "0%" }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between gap-4">
                <p className="text-xs text-muted">
                  Detailed task completion will appear as challenge days ship.
                </p>
                <Button asChild size="sm" variant="outline">
                  <Link href="/challenge">View</Link>
                </Button>
              </div>
            </div>
          </div>
        ) : view === "active" ? (
          <div className="rounded-[20px] border border-dashed border-border p-8 text-center">
            <Trophy className="mx-auto size-8 text-muted" />
            <p className="mt-3 text-sm font-semibold text-foreground">
              No challenge assigned yet
            </p>
            <p className="mt-1 text-[13px] text-muted">
              Complete challenge setup to start building your journey.
            </p>
            <Button asChild className="mt-4" size="sm">
              <Link href="/challenge-setup">Start setup</Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-[20px] bg-control p-8 text-center">
            <Trophy className="mx-auto size-8 text-muted" />
            <p className="mt-3 text-sm font-semibold text-foreground">
              No completed challenges yet
            </p>
            <p className="mt-1 text-[13px] text-muted">
              Finished challenges will be collected here.
            </p>
          </div>
        )}
      </section>

      <section className="mb-10">
        <SectionLabel>Achievements</SectionLabel>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([
            ["7-Day Streak", Repeat2],
            ["First Challenge", Zap],
            ["Consistent", Clock3],
            ["30-Day Streak", LockKeyhole],
          ] as const).map(([badge, Icon]) => (
            <div
              className="rounded-2xl bg-control p-4 text-center"
              key={badge}
            >
              <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-border text-muted">
                <Icon className="size-4" />
              </span>
              <p className="mt-2 text-xs font-semibold text-muted">{badge}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          Achievement history will unlock when the progression API is available.
        </p>
      </section>

      <section>
        <SectionLabel>Level Progress</SectionLabel>
        <div className="rounded-2xl border border-border p-5">
          <p className="text-sm font-semibold text-foreground">
            Progression data is not available yet.
          </p>
          <p className="mt-1 text-[13px] text-muted">
            Your XP and next level will appear here once progression tracking is connected.
          </p>
        </div>
      </section>
    </div>
  );
}

export function NotificationsSettings({
  preferences: initialPreferences,
}: {
  preferences: NotificationPreferencesResponse | null;
}) {
  const [preferences, setPreferences] = React.useState<
    NotificationPreference[] | null
  >(initialPreferences?.preferences ?? null);
  const [loading, setLoading] = React.useState(initialPreferences === null);
  const [saving, setSaving] = React.useState<string | null>(null);
  const [requestError, setRequestError] = React.useState("");

  React.useEffect(() => {
    if (initialPreferences) {
      return;
    }

    let active = true;
    setLoading(true);

    void fetchNotificationPreferences()
      .then((response) => {
        if (active) {
          setPreferences(response.preferences);
          setRequestError("");
        }
      })
      .catch((error) => {
        if (active) {
          setRequestError(
            error instanceof NotificationsServiceError
              ? error.message
              : "We couldn't load your notification preferences. Try again.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [initialPreferences]);

  async function togglePreference(
    preference: NotificationPreference,
    channel: NotificationPreference["channels"][number],
  ) {
    if (saving) {
      return;
    }

    const previous = preferences;
    const next = preferences?.map((item) =>
      item.type === preference.type
        ? {
            ...item,
            channels: item.channels.map((itemChannel) =>
              itemChannel.channel === channel.channel
                ? { ...itemChannel, optedOut: !itemChannel.optedOut }
                : itemChannel,
            ),
          }
        : item,
    );
    setPreferences(next ?? null);
    setSaving(`${preference.type}:${channel.channel}`);
    setRequestError("");

    try {
      const response = await updateNotificationPreference({
        notificationType: preference.type,
        channel: channel.channel,
        optedOut: !channel.optedOut,
      });
      setPreferences([...response.preferences]);
    } catch (error) {
      setPreferences(previous);
      setRequestError(
        error instanceof NotificationsServiceError
          ? error.message
          : "We couldn't save your notification preferences. Try again.",
      );
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="w-full">
      <SectionLabel>Notification Preferences</SectionLabel>
      {loading ? (
        <div className="space-y-3" aria-label="Loading notification preferences">
          {[1, 2, 3].map((item) => (
            <div className="h-[70px] animate-pulse rounded-xl bg-control" key={item} />
          ))}
        </div>
      ) : null}
      {!loading && preferences
        ? preferences.map((preference) => (
            <div className="border-b border-border py-4 last:border-0" key={preference.type}>
              <p className="text-sm font-semibold text-foreground">{preference.label}</p>
              <p className="mt-0.5 text-[13px] leading-5 text-muted">{preference.description}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {preference.channels.map((channel) => (
                  <div className="flex items-center justify-between gap-4 rounded-xl bg-control px-3 py-2.5" key={channel.channel}>
                    <span className="text-xs font-semibold text-muted">{channel.label}</span>
                    <button
                      aria-checked={!channel.optedOut}
                      aria-label={`${preference.label} ${channel.label} notification`}
                      className={cn(
                        "relative h-6 w-11 rounded-full bg-border transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform",
                        !channel.optedOut && "bg-success after:translate-x-5",
                        saving && "cursor-wait opacity-60",
                      )}
                      disabled={saving !== null}
                      onClick={() => void togglePreference(preference, channel)}
                      role="switch"
                      type="button"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))
        : null}
      {requestError ? (
        <p className="mt-4 text-sm font-medium text-destructive" role="alert">
          {requestError}
        </p>
      ) : null}
    </section>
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
        <SectionLabel>Subscription</SectionLabel>
        <Row
          action={
            <Button disabled size="sm">
              Upgrade
            </Button>
          }
          description="Basic analytics and weekly growth tracking"
          title="Free Plan"
        />
      </section>

      <section className="mb-9">
        <SectionLabel>Referral</SectionLabel>
        <Row
          action={
            <Button disabled size="sm" variant="outline">
              <Copy className="size-4" /> Copy
            </Button>
          }
          description="Referral links will appear here when the programme launches."
          title="Your referral link"
        />
      </section>

      <section className="mb-9">
        <SectionLabel>Appearance</SectionLabel>
        <div className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">Theme</p>
            <p className="mt-0.5 text-[13px] text-muted">
              Light / Dark / Follow system
            </p>
          </div>
          <div className="inline-flex self-start rounded-full bg-control p-1">
            {(["light", "dark", "system"] as const).map((theme) => (
              <button
                aria-pressed={preference === theme}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-semibold capitalize text-muted transition-colors",
                  preference === theme &&
                    "bg-background text-foreground shadow-sm",
                )}
                disabled={savingTheme}
                key={theme}
                onClick={() => void saveTheme(theme)}
                type="button"
              >
                {theme}
              </button>
            ))}
          </div>
        </div>
        {themeError ? (
          <p className="mt-2 text-sm font-medium text-destructive" role="alert">
            {themeError}
          </p>
        ) : null}
      </section>

      <section>
        <SectionLabel>Data &amp; Privacy</SectionLabel>
        <Row
          action={<ChevronRight className="size-4 text-muted opacity-40" />}
          description="Data export is not connected yet."
          title="Export my data"
        />
        <Row
          action={<ChevronRight className="size-4 text-destructive opacity-50" />}
          description="Account deletion and the 30-day retention workflow are not connected yet."
          title="Delete my account"
        />
        <p className="mt-3 inline-flex items-center gap-2 text-xs text-muted">
          <Check className="size-3.5 text-success" /> Theme preference syncs to your account.
        </p>
      </section>
    </div>
  );
}
