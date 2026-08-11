"use client";

import * as React from "react";
import { Check, Info, LoaderCircle } from "lucide-react";
import { getNotificationPreferencesAction, setNotificationPreferenceAction } from "@/actions/notifications";
import { Button } from "@/components/ui/button";
import {
  notificationPreferenceKey,
  toggleNotificationPreference,
} from "@/lib/notification-preferences";
import type {
  NotificationPreference,
  NotificationPreferencesResponse,
  NotificationPreferenceUpdate,
} from "@/schemas/notifications.schema";
import type { NotificationPreferencesActionResult } from "@/lib/notification-preference-actions";
import { cn } from "@/lib/utils";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">
      {children}
    </h2>
  );
}

type PreferenceChannel = NotificationPreference["channels"][number];

interface FailedPreference {
  readonly input: NotificationPreferenceUpdate;
  readonly key: string;
  readonly previous: NotificationPreference[];
}

function actionFailure(
  result: NotificationPreferencesActionResult,
  fallbackMessage: string,
): { code: string; message: string } | null {
  return result.ok
    ? null
    : {
        code: result.code,
        message: result.message || fallbackMessage,
      };
}

function ToggleSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading notification preferences">
      {["one", "two", "three", "four"].map((item) => (
        <div className="h-[86px] animate-pulse rounded-2xl bg-control" key={item} />
      ))}
    </div>
  );
}

function PreferenceToggle({
  channel,
  disabled,
  onToggle,
  preference,
  saving,
  saved,
}: {
  channel: PreferenceChannel;
  disabled: boolean;
  onToggle: () => void;
  preference: NotificationPreference;
  saving: boolean;
  saved: boolean;
}) {
  return (
    <div className="flex min-w-[96px] items-center justify-center px-2 py-1.5">
      {saved ? (
        <span className="sr-only" role="status">
          Saved
        </span>
      ) : null}
      <button
        aria-busy={saving}
        aria-checked={!channel.optedOut}
        aria-label={`${preference.label} ${channel.label} notification`}
        className={cn(
          "relative h-6 w-11 rounded-full bg-border transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform",
          !channel.optedOut && "bg-success after:translate-x-5",
          saving && "cursor-wait opacity-70",
        )}
        disabled={disabled}
        onClick={onToggle}
        role="switch"
        type="button"
      >
        {saving ? <LoaderCircle className="absolute inset-0 m-auto size-3.5 animate-spin text-muted" /> : null}
      </button>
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
  const [loadAttempt, setLoadAttempt] = React.useState(0);
  const [saving, setSaving] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState<string | null>(null);
  const [requestError, setRequestError] = React.useState("");
  const [failedPreference, setFailedPreference] =
    React.useState<FailedPreference | null>(null);
  const savedTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const channelColumns = React.useMemo(() => {
    const columns = new Map<PreferenceChannel["channel"], string>();

    preferences?.forEach((preference) => {
      preference.channels.forEach((channel) => {
        if (!columns.has(channel.channel)) {
          columns.set(
            channel.channel,
            channel.channel === "in_app" ? "In-App" : channel.label,
          );
        }
      });
    });

    return Array.from(columns, ([channel, label]) => ({ channel, label }));
  }, [preferences]);

  React.useEffect(() => {
    return () => {
      if (savedTimer.current) {
        clearTimeout(savedTimer.current);
      }
    };
  }, []);

  React.useEffect(() => {
    if (initialPreferences) {
      return;
    }

    let active = true;
    setLoading(true);

    void getNotificationPreferencesAction()
      .then((result) => {
        if (!active) {
          return;
        }

        const failure = actionFailure(
          result,
          "We couldn't load your notification preferences. Try again.",
        );

        if (failure) {
          setRequestError(failure.message);
          return;
        }

        if (result.ok) {
          setPreferences([...result.preferences]);
          setRequestError("");
        }
      })
      .catch(() => {
        if (active) {
          setRequestError(
            "We couldn't load your notification preferences. Try again.",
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
  }, [initialPreferences, loadAttempt]);

  function showSaved(key: string) {
    if (savedTimer.current) {
      clearTimeout(savedTimer.current);
    }

    setSaved(key);
    savedTimer.current = setTimeout(() => setSaved(null), 2_500);
  }

  async function persistPreference(
    input: NotificationPreferenceUpdate,
    previous: NotificationPreference[],
    key: string,
  ) {
    setSaving(key);
    setSaved(null);
    setRequestError("");
    setFailedPreference(null);

    try {
      const result = await setNotificationPreferenceAction(input);
      const failure = actionFailure(
        result,
        "We couldn't save your notification preference. Try again.",
      );

      if (failure) {
        setPreferences(previous);
        setRequestError(failure.message);
        setFailedPreference({ input, key, previous });
        return;
      }

      if (result.ok) {
        setPreferences([...result.preferences]);
        showSaved(key);
      }
    } catch {
      setPreferences(previous);
      setRequestError(
        "We couldn't save your notification preference. Try again.",
      );
      setFailedPreference({ input, key, previous });
    } finally {
      setSaving(null);
    }
  }

  async function togglePreference(
    preference: NotificationPreference,
    channel: PreferenceChannel,
  ) {
    if (saving || !preferences) {
      return;
    }

    const key = notificationPreferenceKey(preference.type, channel.channel);
    const previous = preferences.map((item) => ({
      ...item,
      channels: [...item.channels],
    }));
    const next = toggleNotificationPreference(
      preferences,
      preference.type,
      channel.channel,
    );
    const input: NotificationPreferenceUpdate = {
      channel: channel.channel,
      notificationType: preference.type,
      optedOut: !channel.optedOut,
    };

    setPreferences(next);
    await persistPreference(input, previous, key);
  }

  async function retryFailedPreference() {
    if (!failedPreference || saving) {
      return;
    }

    setPreferences(failedPreference.previous);
    await persistPreference(
      failedPreference.input,
      failedPreference.previous,
      failedPreference.key,
    );
  }

  return (
    <section className="w-full">
      <SectionLabel>Notification Preferences</SectionLabel>

      <div className="mb-5 flex gap-3 rounded-2xl border border-border bg-control p-4">
        <Info className="mt-0.5 size-4 shrink-0 text-muted" />
        <p className="text-[13px] leading-5 text-muted">
          Account-critical messages such as login codes are always sent and
          aren&apos;t managed here.
        </p>
      </div>

      {loading && preferences === null ? <ToggleSkeleton /> : null}

      {!loading && preferences === null ? (
        <div className="rounded-2xl border border-dashed border-border p-6">
          <p className="text-sm font-semibold text-foreground">
            Notification preferences are unavailable.
          </p>
          {requestError ? (
            <p className="mt-2 text-sm font-medium text-destructive" role="alert">
              {requestError}
            </p>
          ) : null}
          <p className="mt-1 text-[13px] leading-5 text-muted">
            We couldn&apos;t load the notification registry. Try again to refresh
            this section.
          </p>
          <Button
            className="mt-4"
            disabled={loading}
            onClick={() => {
              setRequestError("");
              setLoadAttempt((attempt) => attempt + 1);
            }}
            size="sm"
            variant="outline"
          >
            Try again
          </Button>
        </div>
      ) : null}

      {!loading && preferences
        ? channelColumns.length > 0
          ? (
              <>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-border pb-2 sm:gap-6">
                  <span />
                  <div
                    className={cn(
                      "grid gap-2",
                      channelColumns.length > 1 ? "grid-cols-2" : "grid-cols-1",
                    )}
                  >
                    {channelColumns.map((channel) => (
                      <span
                        className="min-w-[96px] text-center text-[11px] font-semibold uppercase tracking-[0.04em] text-muted"
                        key={channel.channel}
                      >
                        {channel.label}
                      </span>
                    ))}
                  </div>
                </div>
                {preferences.map((preference) => (
                  <div
                    className="border-b border-border py-2 last:border-0"
                    key={preference.type}
                  >
                    <div className="flex flex-col gap-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-6">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          {preference.label}
                        </p>
                        <p className="mt-0.5 text-[13px] leading-5 text-muted">
                          {preference.description}
                        </p>
                      </div>
                      <div
                        className={cn(
                          "grid w-fit gap-2 self-end",
                          channelColumns.length > 1
                            ? "grid-cols-2"
                            : "grid-cols-1",
                        )}
                      >
                        {channelColumns.map(({ channel }) => {
                          const preferenceChannel = preference.channels.find(
                            (item) => item.channel === channel,
                          );

                          if (!preferenceChannel) {
                            return <div aria-hidden key={channel} />;
                          }

                          const key = notificationPreferenceKey(
                            preference.type,
                            preferenceChannel.channel,
                          );

                          return (
                            <PreferenceToggle
                              channel={preferenceChannel}
                              disabled={saving !== null}
                              key={channel}
                              onToggle={() =>
                                void togglePreference(preference, preferenceChannel)
                              }
                              preference={preference}
                              saved={saved === key}
                              saving={saving === key}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )
          : null
        : null}

      {requestError && preferences !== null ? (
        <div className="mt-4 flex flex-wrap items-center gap-3" role="alert">
          <p className="text-sm font-medium text-destructive">{requestError}</p>
          {failedPreference ? (
            <Button
              disabled={saving !== null}
              onClick={() => void retryFailedPreference()}
              size="sm"
              type="button"
              variant="ghost"
            >
              Try again
            </Button>
          ) : null}
        </div>
      ) : null}

      {saved ? (
        <p
          aria-live="polite"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-success"
          role="status"
        >
          <Check className="size-4" /> Saved
        </p>
      ) : null}
    </section>
  );
}
