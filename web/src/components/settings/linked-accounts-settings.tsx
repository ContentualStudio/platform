"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  InstagramIcon,
  LinkedInIcon,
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
import {
  disconnectInstagram,
  InstagramServiceError,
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

function PlatformIcon({
  icon: Icon,
  tone,
}: {
  icon: PlatformGlyph;
  tone: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-md",
        tone,
      )}
    >
      <Icon className="size-5.5" />
    </span>
  );
}

/**
 * Design shows a per-platform consent switch. The api has no consent column on
 * `platform_connection` yet, so the control renders in its real position but
 * stays disabled until the backend can store the answer.
 */
function DataConsentRow() {
  return (
    <div className="flex items-center justify-between gap-4 border-y border-border py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">Data Consent</p>
        <p className="text-xs text-muted">
          Allow Contentual to pull and store your Instagram data
        </p>
      </div>
      <span
        aria-disabled="true"
        className="flex h-6 w-11 shrink-0 items-center rounded-full bg-control p-0.5 opacity-60"
        role="switch"
        aria-checked="true"
        aria-label="Data consent (coming soon)"
        title="Consent controls are coming soon"
      >
        <span className="ml-auto size-5 rounded-full bg-background" />
      </span>
    </div>
  );
}

function ConnectedInstagramCard({
  connectedSince,
}: {
  connectedSince: string | null;
}) {
  const router = useRouter();
  const [disconnecting, setDisconnecting] = React.useState(false);
  const [error, setError] = React.useState("");

  async function disconnect() {
    setDisconnecting(true);
    setError("");

    try {
      await disconnectInstagram();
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
            <p className="truncate text-sm text-muted">Account connected</p>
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

      <DataConsentRow />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          className="min-h-0 rounded-full border-destructive px-4 py-2 text-sm font-semibold text-destructive"
          disabled={disconnecting}
          onClick={() => void disconnect()}
          size="sm"
          type="button"
          variant="outline"
        >
          {disconnecting ? <Spinner className="size-4" /> : null}
          {disconnecting ? "Disconnecting…" : "Disconnect"}
        </Button>
        {error ? (
          <p className="text-sm font-medium text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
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
  setup,
}: {
  analytics: AnalyticsSnapshotResponse | null;
  setup: ChallengeSetupStatus | null;
}) {
  // The snapshot is authoritative about the live connection; the setup answer
  // is the fallback for users whose snapshot read failed.
  const connected =
    analytics?.connected ?? setup?.answers.instagramConnected === true;
  const connectedSince = analytics?.snapshot?.connectedSince ?? null;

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
