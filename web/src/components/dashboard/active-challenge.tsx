import Link from "next/link";
import { Repeat } from "lucide-react";
import { ChallengeCalendar } from "@/components/dashboard/challenge-calendar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChallengeProgress } from "@/lib/challenge-progress";

interface ActiveChallengeProps {
  programmeTitle: string;
  programmeDescription: string;
  progress: ChallengeProgress;
  /** Day 1's local date, for the window between "Begin" and Day 1 arriving. */
  startsOnLabel: string;
  instagramConnected: boolean;
}

// The export's card button is black in light and accent in dark, which no
// existing Button variant covers.
const cardButtonClass =
  "bg-primary text-primary-foreground dark:bg-accent dark:text-accent-foreground";

export function ActiveChallenge({
  programmeTitle,
  programmeDescription,
  progress,
  startsOnLabel,
  instagramConnected,
}: ActiveChallengeProps) {
  const dayLabel = `Day ${String(progress.currentDay).padStart(2, "0")}/${progress.totalDays}`;

  return (
    <main className="w-full">
      <Divider />
      <ChallengeCalendar days={progress.days} />
      <Divider className="mt-0" />

      <SectionHeading
        subtitle="Your current challenges and tasks:"
        title="See Your Active Challenge"
      />

      <div className="mb-12 grid grid-cols-1 gap-6 min-[920px]:grid-cols-2">
        <Card>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.04em] text-muted">
            {programmeTitle}
          </p>
          <p className="mb-2 text-[28px] font-extrabold leading-[1.1] tracking-tight text-foreground">
            {progress.hasStarted ? dayLabel : "Starting soon"}
          </p>
          <p className="mb-6 text-[15px] text-[var(--ds-muted-strong)]">
            {progress.hasStarted
              ? programmeDescription
              : `Your first task unlocks on ${startsOnLabel}.`}
          </p>
          <Button asChild className={cardButtonClass}>
            <Link href="/challenge">View Daily Tasks</Link>
          </Button>
        </Card>

        <InsightsCard instagramConnected={instagramConnected} />
      </div>

      <SectionHeading
        subtitle="View your top performance and improvements:"
        title="See Your Progress"
      />

      <div className="mb-12 grid grid-cols-1 gap-6 min-[920px]:grid-cols-2">
        <Card className="text-center">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-accent-soft">
            <Repeat aria-hidden className="size-6 text-[#ff5a1f]" />
          </span>
          <p className="mb-2 text-xl font-bold text-foreground">
            {progress.hasStarted
              ? "Congrats! You're On A Roll!"
              : "You're All Set!"}
          </p>
          <p className="text-sm leading-relaxed text-[var(--ds-muted-strong)]">
            {progress.hasStarted
              ? "Keep completing daily challenges to build your streak. You're making great progress — stay consistent!"
              : `Your programme is ready to go. Day 1 opens on ${startsOnLabel}.`}
          </p>
        </Card>

        <Card className="text-center">
          <ProgressRing percent={progress.progressPercent} />
          <p className="mb-2 text-sm text-muted">Current Progress</p>
          <p className="text-[13px] text-muted">
            Keep going — you&apos;re building momentum!
          </p>
        </Card>
      </div>
    </main>
  );
}

function InsightsCard({ instagramConnected }: { instagramConnected: boolean }) {
  // Follower counts need the Instagram integration that [Analytics] owns, so
  // this card offers the route in rather than inventing a number.
  if (!instagramConnected) {
    return (
      <Card>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.04em] text-muted">
          Insights
        </p>
        <p className="mb-2 text-[28px] font-extrabold leading-[1.1] tracking-tight text-foreground">
          Not connected
        </p>
        <p className="mb-6 text-[15px] text-[var(--ds-muted-strong)]">
          Link your Instagram to track follower growth alongside your challenge.
        </p>
        <Button asChild className={cardButtonClass}>
          <Link href="/platforms">Connect Instagram</Link>
        </Button>
      </Card>
    );
  }

  return (
    <Card>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.04em] text-muted">
        Insights
      </p>
      <p className="mb-2 text-[28px] font-extrabold leading-[1.1] tracking-tight text-foreground">
        Instagram connected
      </p>
      <p className="mb-6 text-[15px] text-[var(--ds-muted-strong)]">
        View your follower growth and post performance.
      </p>
      <Button asChild className={cardButtonClass}>
        <Link href="/analytics">See Insights</Link>
      </Button>
    </Card>
  );
}

// The export draws its ring with a rotated border, which can only ever show a
// quarter arc — an SVG track/arc pair keeps the same 100px/6px geometry while
// actually reflecting the percentage.
function ProgressRing({ percent }: { percent: number }) {
  const radius = 47;
  const circumference = 2 * Math.PI * radius;

  return (
    <svg
      aria-label={`${percent}% complete`}
      className="mx-auto mb-4 size-[100px] -rotate-90"
      role="img"
      viewBox="0 0 100 100"
    >
      <circle
        className="stroke-control"
        cx="50"
        cy="50"
        fill="none"
        r={radius}
        strokeWidth="6"
      />
      <circle
        className="stroke-accent transition-[stroke-dashoffset] duration-500 ease-contentual"
        cx="50"
        cy="50"
        fill="none"
        r={radius}
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - percent / 100)}
        strokeLinecap="round"
        strokeWidth="6"
      />
      <text
        className="rotate-90 fill-foreground text-2xl font-extrabold"
        dominantBaseline="central"
        textAnchor="middle"
        // Rotating the ring to start at 12 o'clock would take the label with
        // it, so the label spins back about the same center.
        style={{ transformOrigin: "50px 50px" }}
        x="50"
        y="50"
      >
        {percent}%
      </text>
    </svg>
  );
}

function SectionHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <>
      <h2 className="mb-1 text-2xl font-extrabold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mb-6 text-[15px] text-muted">{subtitle}</p>
    </>
  );
}

function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-[36px] bg-surface p-8", className)}>
      {children}
    </div>
  );
}

function Divider({ className }: { className?: string }) {
  return <div className={cn("my-4 h-px w-full bg-border", className)} />;
}
