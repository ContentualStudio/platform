"use client";

import * as React from "react";
import { CheckCheck, Clock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { UserAvatar } from "@/components/dashboard/user-avatar";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  YouTubeIcon,
} from "@/components/settings/platform-icons";
import { Button } from "@/components/ui/button";
import type { AnalyticsSnapshotResponse } from "@/lib/analytics-snapshot";
import { deriveChallengeProgress } from "@/lib/challenge-progress";
import { cn } from "@/lib/utils";
import type { ChallengeSetupStatus } from "@/schemas/challenge-setup.schema";
import type { ProfileResponse } from "@/schemas/onboarding.schema";

const pillButtonClass =
  "min-h-0 rounded-full border-border px-4 py-2 text-sm font-semibold text-muted";

// Level XP, points breakdown and badges are recorded by the api (user_level,
// user_streak) but not yet readable — there is no GET on the gamification
// module. The cards render their real shape with an unavailable state rather
// than inventing numbers; wire them up when the read endpoint lands.
const NO_VALUE = "—";

const pointSources = [
  "Daily Tasks",
  "Week Completion",
  "Programmes",
  "Platform Connected",
  "Streaks",
  "Follower Milestones",
] as const;

const badgeCatalogue = [
  { image: "first-take.png", name: "First Take" },
  { image: "hat-trick.png", name: "Hat Trick" },
  { image: "warming-up.png", name: "Warming Up" },
  { image: "first-stretch.png", name: "First Stretch" },
  { image: "first-step.png", name: "First Step" },
  { image: "foundations-built.png", name: "Foundations Built" },
  { image: "first-100-fans.png", name: "First 100 Fans" },
  { image: "the-thousand-club.png", name: "The Thousand Club" },
] as const;

const platformMarks: ReadonlyArray<{
  icon: (props: { className?: string }) => React.ReactElement;
  name: string;
  tone: string;
}> = [
  { icon: YouTubeIcon, name: "YouTube", tone: "text-tint-red" },
  { icon: FacebookIcon, name: "Facebook", tone: "text-tint-blue" },
  { icon: InstagramIcon, name: "Instagram", tone: "text-tint-purple" },
  { icon: LinkedInIcon, name: "LinkedIn", tone: "text-tint-indigo" },
];

function JourneyMetric({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div>
      <div className="text-3xl font-extrabold leading-none tracking-tight text-foreground">
        {value ?? NO_VALUE}
      </div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  );
}

function PlatformMarks({ platforms }: { platforms: readonly string[] }) {
  const marks = platformMarks.filter(
    (mark) => platforms.length === 0 || platforms.includes(mark.name),
  );

  if (marks.length === 0) {
    return null;
  }

  return (
    <ul aria-label="Focus platforms" className="flex flex-wrap gap-3">
      {marks.map(({ icon: Icon, name, tone }) => (
        <li key={name} title={name}>
          <Icon className={cn("size-5", tone)} />
        </li>
      ))}
    </ul>
  );
}

function CardSubheading({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
      {children}
    </p>
  );
}

function LevelProgressCard() {
  return (
    <section
      aria-labelledby="level-progress-title"
      className="rounded-xl bg-surface p-6"
    >
      <h2
        className="mb-5 text-base font-bold text-foreground"
        id="level-progress-title"
      >
        Level Progress
      </h2>

      <div className="mb-5 flex items-center gap-4">
        <span
          aria-hidden
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-control text-2xl font-extrabold text-muted"
        >
          {NO_VALUE}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold text-foreground">
            Level not available yet
          </p>
          <p className="text-sm text-muted">
            Your XP appears here once level tracking goes live.
          </p>
        </div>
      </div>

      <div
        aria-hidden
        className="mb-2 h-2 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full w-0 rounded-full bg-accent" />
      </div>
      <div className="flex justify-between text-xs text-muted">
        <span>XP to next level</span>
        <span>{NO_VALUE}</span>
      </div>

      <div className="mt-4">
        <CardSubheading>Points Breakdown</CardSubheading>
        <ul>
          {pointSources.map((source) => (
            <li
              className="flex items-center justify-between border-b border-border py-2 last:border-0"
              key={source}
            >
              <span className="text-sm font-medium text-foreground">
                {source}
              </span>
              <span className="text-sm font-bold text-muted">{NO_VALUE}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function AchievementsCard() {
  return (
    <section
      aria-labelledby="achievements-title"
      className="rounded-xl bg-surface p-6"
    >
      <h2
        className="mb-4 text-base font-bold text-foreground"
        id="achievements-title"
      >
        Achievements
      </h2>

      <CardSubheading>Recently Unlocked</CardSubheading>
      <p className="mb-4 text-sm text-muted">
        No badges unlocked yet — complete daily tasks to earn your first.
      </p>

      <CardSubheading>All Badges</CardSubheading>
      <ul className="grid grid-cols-4 gap-3">
        {badgeCatalogue.map(({ image, name }) => (
          <li
            className="rounded-lg bg-background p-4 text-center"
            key={name}
          >
            <Image
              alt=""
              aria-hidden="true"
              className="mx-auto mb-2 size-15 object-contain opacity-45 grayscale drop-shadow-sm"
              height={60}
              src={`/brand/badges/${image}`}
              width={60}
            />
            <span className="text-xs font-semibold text-muted">{name}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">
        Badges stay locked until achievement tracking is switched on.
      </p>
    </section>
  );
}

interface HistoryEntry {
  completed: boolean;
  percent: number;
  title: string;
}

function ChallengeHistoryRow({ completed, percent, title }: HistoryEntry) {
  const Icon = completed ? CheckCheck : Clock;

  return (
    <li className="flex items-center justify-between gap-4 border-b border-border py-3.5 last:border-0">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-md",
            completed
              ? "bg-tint-green-soft text-tint-green"
              : "bg-accent-soft text-accent",
          )}
        >
          <Icon className="size-4.5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {title}
          </p>
          <p
            className={cn(
              "text-xs",
              completed ? "text-muted" : "text-accent font-semibold",
            )}
          >
            {completed ? "Completed" : "In Progress"}
          </p>
        </div>
      </div>
      <span className="text-sm font-bold text-foreground">{percent}%</span>
    </li>
  );
}

export function JourneySettings({
  analytics,
  profile,
  setup,
}: {
  analytics: AnalyticsSnapshotResponse | null;
  profile: ProfileResponse;
  setup: ChallengeSetupStatus | null;
}) {
  const programme = setup?.assignedProgramme;
  const progress = deriveChallengeProgress({
    day1ScheduledFor: setup?.day1ScheduledFor ?? null,
    durationDays: programme?.durationDays,
    timezone: profile.stage1.timezone,
  });
  const displayName = profile.stage1.name || profile.user.name;
  const bio = profile.stage1.bio?.trim();
  const region = profile.stage1.region || "Region not set";
  const followers = analytics?.snapshot?.followers ?? null;
  const completed = setup?.programmeCompleted === true;
  const history: HistoryEntry[] = programme
    ? [
        {
          completed,
          percent: completed ? 100 : (progress?.progressPercent ?? 0),
          title: programme.title,
        },
      ]
    : [];

  return (
    <div className="w-full">
      <section aria-labelledby="journey-profile-title" className="mb-8">
        <div className="flex flex-wrap items-start gap-5">
          <UserAvatar
            className="size-18 bg-[var(--ds-accent-gradient)] text-background"
            fallback="icon"
            image={profile.user.image}
            name={displayName}
          />
          <div className="min-w-45 flex-1">
            <h2
              className="text-2xl font-bold tracking-tight text-foreground"
              id="journey-profile-title"
            >
              {displayName}
            </h2>
            <p className="mt-0.5 text-sm text-muted">{region}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                className={pillButtonClass}
                disabled
                size="sm"
                type="button"
                variant="outline"
              >
                Share
              </Button>
              <Button
                asChild
                className={pillButtonClass}
                size="sm"
                type="button"
                variant="outline"
              >
                <Link href="/settings/profile">Settings</Link>
              </Button>
            </div>
            {bio ? (
              <p className="mt-3 max-w-xl whitespace-pre-line text-sm leading-6 text-muted">
                {bio}
              </p>
            ) : null}
          </div>
          <div className="pt-1 sm:ml-auto">
            <div className="flex gap-8">
              <JourneyMetric label="Following" value={null} />
              <JourneyMetric
                label="Followers"
                value={
                  followers === null ? null : followers.toLocaleString("en-US")
                }
              />
            </div>
            <div className="mt-3">
              <PlatformMarks platforms={profile.stage1.platforms ?? []} />
            </div>
          </div>
        </div>
      </section>

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <LevelProgressCard />
        <AchievementsCard />
      </div>

      <section aria-labelledby="challenge-history-title">
        <h2
          className="mb-4 text-xl font-bold tracking-tight text-foreground"
          id="challenge-history-title"
        >
          Challenge History
        </h2>
        <div className="rounded-xl bg-surface p-6">
          {history.length === 0 ? (
            <div className="flex min-h-30 flex-col items-center justify-center gap-3 text-center">
              <Clock aria-hidden className="size-10 text-muted opacity-40" />
              <p className="text-sm text-muted">
                No programmes yet. Start your first challenge!
              </p>
            </div>
          ) : (
            <ul>
              {history.map((entry) => (
                <ChallengeHistoryRow key={entry.title} {...entry} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
