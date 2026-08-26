"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  InstagramIcon,
  LinkedInIcon,
  PlatformIcon,
  TikTokIcon,
  YouTubeIcon,
} from "@/components/settings/platform-icons";
import {
  SettingsSectionLabel,
  SettingsStatusBadge,
} from "@/components/settings/settings-ui";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { AnalyticsSnapshotResponse } from "@/lib/analytics-snapshot";
import { cn } from "@/lib/utils";
import type { ChallengeSetupStatus } from "@/schemas/challenge-setup.schema";
import type { InstagramConnectionResponse } from "@/lib/instagram-connection";
import {
  disconnectInstagram,
  InstagramServiceError,
  setInstagramConsent,
} from "@/services/instagram.service";

const compactOutlineButtonClass =
  "min-h-0 rounded-full border-border px-4 py-2 text-sm font-semibold text-muted";

type PlatformGlyph = (props: { className?: string }) => React.ReactElement;

const comingSoonPlatforms: ReadonlyArray<{
  icon: PlatformGlyph;
  name: string;
  tone: string;
}> = [
  { icon: YouTubeIcon, name: "YouTube", tone: "bg-tint-red-soft text-tint-red" },
  { icon: TikTokIcon, name: "TikTok", tone: "bg-control text-foreground" },
  {
    icon: LinkedInIcon,
    name: "LinkedIn",
    tone: "bg-tint-indigo-soft text-tint-indigo",
  },
];

/**
 * The per-platform data-consent switch.
 *
 * Withdrawing consent is not the same as disconnecting: the connection and the
 * history stay, and the daily pull stops. That distinction is the reason both
 * controls exist on this card — one pauses, the other deletes.
 */
function DataConsentRow({ granted }: { granted: boolean }) {
  const router = useRouter();
  const [consent, setConsent] = React.useState(granted);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  async function toggle() {
    const next = !consent;

    setSaving(true);
    setError("");
    // Optimistic: the switch is the feedback, and a spinner on a toggle reads
    // as a broken toggle.
    setConsent(next);

    try {
      await setInstagramConsent(next);
      router.refresh();
    } catch (caught) {
      setConsent(!next);
      setError(
        caught instanceof InstagramServiceError
          ? caught.message
          : "We couldn't update your data consent. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border-y border-border py-3.5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Data Consent</p>
          <p className="text-xs text-muted">
            {consent
              ? "Contentual pulls and stores your Instagram data daily"
              : "Paused — your history is kept, but nothing new is collected"}
          </p>
        </div>
        <button
          aria-checked={consent}
          aria-label="Allow Contentual to pull and store your Instagram data"
          className={cn(
            "flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors",
            consent ? "bg-accent" : "bg-control",
            saving && "opacity-60",
          )}
          disabled={saving}
          onClick={() => void toggle()}
          role="switch"
          type="button"
        >
          <span
            className={cn(
              "size-5 rounded-full bg-background transition-transform",
              consent && "translate-x-5",
            )}
          />
        </button>
      </div>
      {error ? (
        <p className="mt-2 text-xs font-semibold text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ConnectedInstagramCard({
  connectedSince,
  dataConsent,
  username,
}: {
  connectedSince: string | null;
  dataConsent: boolean;
  username: string | null;
}) {
  const router = useRouter();
  const [disconnecting, setDisconnecting] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [error, setError] = React.useState("");

  async function disconnect() {
    setDisconnecting(true);
    setError("");

    try {
      await disconnectInstagram();
      setConfirming(false);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof InstagramServiceError
          ? caught.message
          : "We couldn't disconnect Instagram. Try again.",
      );
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="mb-4 rounded-xl bg-surface p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <PlatformIcon
            icon={InstagramIcon}
            tone="bg-tint-purple-soft text-tint-purple"
          />
          <div className="min-w-0">
            <p className="text-base font-bold text-foreground">Instagram</p>
            <p className="truncate text-sm text-muted">
              {username ? `@${username}` : "Account connected"}
            </p>
          </div>
        </div>
        <SettingsStatusBadge variant="connected">Connected</SettingsStatusBadge>
      </div>

      <div className="mb-5 flex items-center gap-2 text-sm text-muted">
        <Clock aria-hidden className="size-3.5" />
        <span>
          {connectedSince
            ? `Connected since ${connectedSince}`
            : "Sync history not available yet"}
        </span>
      </div>

      <DataConsentRow granted={dataConsent} />

      {confirming ? (
        <div className="mt-4 rounded-2xl border border-destructive p-4">
          <p className="mb-2 text-sm font-semibold text-foreground">
            Disconnect Instagram and delete your data?
          </p>
          {/* Spelled out rather than softened: this is irreversible, and the
              follower badges going is the part people do not expect. */}
          <p className="mb-4 text-sm text-muted">
            This permanently deletes your growth history, your daily snapshots,
            your post metrics and every badge you earned from follower
            milestones. It cannot be undone. Your account, your programme
            progress and the badges you earned by doing the work are kept.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              className="min-h-0 rounded-full border-destructive px-4 py-2 text-sm font-semibold text-destructive"
              disabled={disconnecting}
              onClick={() => void disconnect()}
              size="sm"
              type="button"
              variant="outline"
            >
              {disconnecting ? <Spinner className="size-4" /> : null}
              {disconnecting ? "Disconnecting…" : "Yes, delete my Instagram data"}
            </Button>
            <Button
              disabled={disconnecting}
              onClick={() => setConfirming(false)}
              size="sm"
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
          </div>
          {error ? (
            <p className="mt-3 text-sm font-semibold text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            className="min-h-0 rounded-full border-destructive px-4 py-2 text-sm font-semibold text-destructive"
            onClick={() => setConfirming(true)}
            size="sm"
            type="button"
            variant="outline"
          >
            Disconnect
          </Button>
        </div>
      )}
    </div>
  );
}

function DisconnectedInstagramCard() {
  return (
    <div className="mb-4 rounded-xl bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <PlatformIcon
            icon={InstagramIcon}
            tone="bg-tint-purple-soft text-tint-purple"
          />
          <div className="min-w-0">
            <p className="text-base font-bold text-foreground">Instagram</p>
            <p className="text-sm text-muted">
              Connect Instagram to unlock follower insights and analytics.
            </p>
          </div>
        </div>
        <Button
          asChild
          className={compactOutlineButtonClass}
          size="sm"
          variant="outline"
        >
          <Link href="/platforms">Connect</Link>
        </Button>
      </div>
    </div>
  );
}

function ComingSoonCard({
  icon,
  name,
  tone,
}: {
  icon: PlatformGlyph;
  name: string;
  tone: string;
}) {
  return (
    <div className="mb-4 rounded-xl bg-surface p-6 opacity-50 last:mb-0">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <PlatformIcon icon={icon} tone={tone} />
          <div className="min-w-0">
            <p className="text-base font-bold text-foreground">{name}</p>
            <p className="text-sm text-muted">Coming soon</p>
          </div>
        </div>
        <SettingsStatusBadge>Coming soon</SettingsStatusBadge>
      </div>
    </div>
  );
}

export function LinkedAccountsSettings({
  analytics,
  connection,
  setup,
}: {
  analytics: AnalyticsSnapshotResponse | null;
  connection: InstagramConnectionResponse | null;
  setup: ChallengeSetupStatus | null;
}) {
  // The connection endpoint is authoritative — it is the only source that knows
  // about consent and account type. The snapshot and the setup answer remain as
  // fallbacks for a user whose connection read failed.
  const connected =
    connection?.connected ??
    analytics?.connected ??
    setup?.answers.instagramConnected === true;
  const connectedSince =
    connection?.connection?.connectedAt ??
    analytics?.snapshot?.connectedSince ??
    null;

  return (
    <section className="w-full">
      <SettingsSectionLabel>Connected Platforms</SettingsSectionLabel>
      {connected ? (
        <ConnectedInstagramCard
          connectedSince={
            connectedSince
              ? new Date(connectedSince).toLocaleDateString("en-US", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : null
          }
          dataConsent={connection?.connection?.dataConsent ?? false}
          username={connection?.connection?.username ?? null}
        />
      ) : (
        <DisconnectedInstagramCard />
      )}
      {comingSoonPlatforms.map((platform) => (
        <ComingSoonCard
          icon={platform.icon}
          key={platform.name}
          name={platform.name}
          tone={platform.tone}
        />
      ))}
    </section>
  );
}
