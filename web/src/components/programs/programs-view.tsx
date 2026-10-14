"use client";

import { CalendarDays, Check, Clock, Flame, SlidersHorizontal, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ProgrammeFeatureIcon } from "@/components/challenge-setup/programme-feature-icon";
import { EligibleProgrammesView } from "@/components/programs/eligible-programmes-view";
import { badgeCatalogue } from "@/lib/badge-catalogue";
import { calendarWindow } from "@/lib/challenge-progress";
import type { ChallengeProgress } from "@/lib/challenge-progress";
import { coverForProgramme } from "@/lib/programme-cover";
import type { ProgramsTab } from "@/lib/programs";
import { cn } from "@/lib/utils";
import type { Programme } from "@/schemas/challenge-setup.schema";
import type { EligibleProgramme } from "@/schemas/eligible-programme.schema";
import type {
  ProgrammeTask,
  ProgrammeTaskProgress,
} from "@/schemas/programme-task.schema";

const PROGRAMME_TABS: { id: ProgramsTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "tasks", label: "Daily Tasks" },
  { id: "achievements", label: "Achievements" },
  { id: "programmes", label: "All Programmes" },
];

// With nothing under way the programme tabs have nothing to show, so the
// catalogue is the page.
const NO_PROGRAMME_TABS: { id: ProgramsTab; label: string }[] = [
  { id: "programmes", label: "All Programmes" },
];

type ProgramsViewProps = {
  initialTab: ProgramsTab;
  /** Null when the eligible list could not be loaded. */
  programmes: EligibleProgramme[] | null;
} & (
  | {
      programme: Programme;
      progress: ChallengeProgress;
      tasks: ProgrammeTask[];
      taskProgress: ProgrammeTaskProgress[];
    }
  | {
      programme: null;
      progress?: undefined;
      tasks?: undefined;
      taskProgress?: undefined;
    }
);

export function ProgramsView(props: ProgramsViewProps) {
  const { initialTab, programmes } = props;
  const hasProgramme = props.programme !== null;
  const tabs = hasProgramme ? PROGRAMME_TABS : NO_PROGRAMME_TABS;
  const router = useRouter();
  const [tab, setTab] = useState<ProgramsTab>(
    hasProgramme ? initialTab : "programmes",
  );

  useEffect(() => {
    setTab(hasProgramme ? initialTab : "programmes");
  }, [hasProgramme, initialTab]);

  const selectTab = useCallback(
    (next: ProgramsTab) => {
      setTab(next);
      const query = next === "overview" ? "/programs" : `/programs?tab=${next}`;
      router.replace(query, { scroll: false });
    },
    [router],
  );

  return (
    <div className="w-full">
      <ProgramsTabNav onSelect={selectTab} tab={tab} tabs={tabs} />

      {props.programme !== null && tab === "overview" ? (
        <>
          <OverviewCard
            onLearnMore={() => selectTab("tasks")}
            programme={props.programme}
          />
          <HowItWorks />
          <PotentialAchievements />
        </>
      ) : null}
      {props.programme !== null && tab === "tasks" ? (
        <DailyTasksPanel
          progress={props.progress}
          taskProgress={props.taskProgress}
          tasks={props.tasks}
        />
      ) : null}
      {props.programme !== null && tab === "achievements" ? (
        <AchievementsPanel progress={props.progress} />
      ) : null}
      {tab === "programmes" ? (
        programmes ? (
          <EligibleProgrammesView embedded programmes={programmes} />
        ) : (
          <p className="rounded-2xl bg-surface p-6 text-sm text-muted">
            We couldn&apos;t load the programmes available to you. Refresh to
            try again.
          </p>
        )
      ) : null}
    </div>
  );
}

function ProgramsTabNav({
  onSelect,
  tab,
  tabs,
}: {
  onSelect: (tab: ProgramsTab) => void;
  tab: ProgramsTab;
  tabs: { id: ProgramsTab; label: string }[];
}) {
  return (
    <nav
      aria-label="Program sections"
      className="-mx-1 mb-4 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div
        className="flex min-w-max border-b border-border"
        role="tablist"
      >
        {tabs.map((item, index) => {
          const selected = tab === item.id;

          return (
            <button
              aria-selected={selected}
              className={cn(
                "relative whitespace-nowrap px-5 py-2.5 text-sm font-semibold text-muted transition-colors duration-150 hover:text-foreground focus-visible:z-10 focus-visible:text-foreground",
                index === 0 && "pl-0",
                selected && "text-foreground",
              )}
              key={item.id}
              onClick={() => onSelect(item.id)}
              role="tab"
              type="button"
            >
              {item.label}
              {selected ? (
                <span
                  className={cn(
                    "absolute -bottom-px h-0.5 bg-accent",
                    index === 0 ? "left-0 right-5" : "left-5 right-5",
                  )}
                />
              ) : null}
            </button>
          );
        })}
        <Link
          className="ml-auto whitespace-nowrap px-5 py-2.5 text-sm font-semibold text-muted transition-colors hover:text-foreground"
          href="/programs/history"
        >
          History
        </Link>
      </div>
    </nav>
  );
}

function OverviewCard({
  programme,
  onLearnMore,
}: {
  programme: Programme;
  onLearnMore: () => void;
}) {
  const typeFeature = programme.features[0];
  const focusFeature = programme.features[1];

  return (
    <article className="mb-16 flex flex-col overflow-hidden rounded-2xl bg-surface md:flex-row">
      <div className="relative min-h-[360px] w-full md:w-[35%]">
        <Image
          alt=""
          className="object-cover"
          fill
          priority
          sizes="(min-width: 768px) 35vw, 100vw"
          src={coverForProgramme(programme.id)}
        />
      </div>
      <div className="flex w-full flex-col justify-center px-8 py-12 md:w-[65%] md:px-13">
        <h2 className="mb-2 text-4xl font-extrabold leading-heading tracking-tight text-foreground">
          {programme.title}
        </h2>
        <p className="mb-7 text-sm leading-normal text-muted">
          {programme.description}
        </p>
        <div className="mb-7 flex flex-wrap items-center gap-3">
          <button
            className="inline-flex h-10 w-[180px] items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background transition-opacity hover:opacity-85 dark:bg-accent dark:text-accent-foreground"
            onClick={onLearnMore}
            type="button"
          >
            Learn More
          </button>
          <Link
            className="inline-flex h-10 items-center justify-center rounded-full border border-border px-5 text-sm font-semibold text-foreground transition-colors hover:bg-control-hover"
            href="/week-ahead"
          >
            Week ahead
          </Link>
        </div>
        <div className="mb-7 flex flex-col gap-3">
          {typeFeature ? (
            <FeatureRow icon={typeFeature.icon} label="Challenge Type">
              {typeFeature.label}
            </FeatureRow>
          ) : null}
          {focusFeature ? (
            <FeatureRow icon={focusFeature.icon} label="Focus">
              {focusFeature.label}
            </FeatureRow>
          ) : null}
        </div>
        <div className="mb-7 h-px bg-border" />
        <div className="flex flex-wrap items-center gap-12">
          <div>
            <p className="mb-1 text-sm font-normal uppercase tracking-wide text-muted">
              Difficulty
            </p>
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  className={cn(
                    "size-3.5",
                    index < programme.difficulty
                      ? "fill-foreground text-foreground"
                      : "text-border",
                  )}
                  key={index}
                />
              ))}
              <span className="ml-2 text-sm text-muted">
                {programme.level}
              </span>
            </div>
          </div>
          <div>
            <p className="mb-1 text-sm font-normal uppercase tracking-wide text-muted">
              Duration
            </p>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Clock aria-hidden className="size-3.5" />
              {programme.durationLabel}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

function FeatureRow({
  icon,
  label,
  children,
}: {
  icon: Programme["features"][number]["icon"];
  label: string;
  children: string;
}) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted">
      <ProgrammeFeatureIcon className="size-4 shrink-0" icon={icon} />
      <span className="font-semibold text-foreground">{label}:</span>
      {children}
    </p>
  );
}

const DAY_TYPE_LABELS: Record<string, string> = {
  push: "Push",
  protect: "Protect",
  recharge: "Recharge",
};

function DailyTasksPanel({
  progress,
  taskProgress,
  tasks,
}: {
  progress: ChallengeProgress;
  taskProgress: ProgrammeTaskProgress[];
  tasks: ProgrammeTask[];
}) {
  const weekDays = calendarWindow(progress.days, progress.currentDay);
  const weekDayNumbers = new Set(
    weekDays.map((day) => day.dayNumber).filter(Boolean),
  );
  const gridTasks = tasks
    .filter((task) => weekDayNumbers.has(dayNumberOf(task)))
    .slice(0, 4);
  // Green means the task was logged as done, not merely that its day passed.
  const completedTaskIds = new Set(
    taskProgress
      .filter((record) => record.outcome === "completed")
      .map((record) => record.taskId),
  );

  return (
    <div className="mx-auto w-full max-w-[1360px]">
      <div className="mb-9 flex items-center justify-between gap-6">
        <h2 className="text-4xl font-extrabold leading-heading tracking-tight text-foreground">
          Daily Tasks
        </h2>
        <button
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-muted opacity-50"
          disabled
          type="button"
        >
          <SlidersHorizontal aria-hidden className="size-3.5" />
          Customize
        </button>
      </div>

      {gridTasks.length > 0 ? (
        <div className="mb-8 grid grid-cols-1 gap-5 min-[720px]:grid-cols-2 min-[1100px]:grid-cols-4">
          {gridTasks.map((task) => (
            <TaskTile
              completed={completedTaskIds.has(task.id)}
              key={task.id}
              progress={progress}
              task={task}
            />
          ))}
        </div>
      ) : (
        <p className="mb-8 text-base text-muted">
          Daily tasks will appear here once this week&apos;s programme content
          is available.
        </p>
      )}

      <h3 className="mb-4 text-2xl font-semibold leading-heading tracking-tight text-foreground">
        Checklist
      </h3>
      <div className="flex flex-col gap-4">
        {tasks.length === 0 ? (
          <p className="text-base text-muted">No tasks published yet.</p>
        ) : (
          tasks.map((task) => (
            <ChecklistRow
              completed={completedTaskIds.has(task.id)}
              key={task.id}
              task={task}
            />
          ))
        )}
      </div>
    </div>
  );
}

function TaskTile({
  completed,
  task,
  progress,
}: {
  completed: boolean;
  task: ProgrammeTask;
  progress: ChallengeProgress;
}) {
  const dayNumber = dayNumberOf(task);
  const calendarDay = progress.days[dayNumber - 1];
  const isToday = dayNumber === progress.currentDay;
  const dayType = task.dayType ? DAY_TYPE_LABELS[task.dayType] : null;

  return (
    <div
      className={cn(
        "flex aspect-square w-full min-h-[250px] min-w-0 flex-col items-center justify-center rounded-2xl px-6 py-8 text-center min-[1100px]:min-h-0",
        completed
          ? "bg-tint-green-soft text-tint-green dark:text-foreground"
          : isToday
            ? "bg-accent text-accent-foreground"
            : "bg-surface text-foreground",
      )}
    >
      {completed ? (
        <span
          aria-hidden
          className="mb-3 flex size-9 items-center justify-center rounded-full bg-success text-accent-foreground"
        >
          <Check className="size-[18px]" strokeWidth={2.5} />
        </span>
      ) : null}
      <p className="text-5xl font-extrabold leading-none">
        {calendarDay?.dayOfMonth ?? String(dayNumber).padStart(2, "0")}
      </p>
      <p
        className={cn(
          "mb-2 text-sm font-semibold uppercase tracking-wide",
          isToday && !completed ? "text-accent-foreground" : "text-muted",
        )}
      >
        {calendarDay?.weekdayLabel ?? `Day ${dayNumber}`}
      </p>
      {dayType ? (
        <span
          className={cn(
            "mb-2 rounded-full px-3 py-1 text-2xs font-extrabold uppercase tracking-wide",
            isToday && !completed
              ? "bg-accent-foreground/20 text-accent-foreground"
              : "bg-background text-foreground",
          )}
        >
          {dayType}
        </span>
      ) : null}
      <p className="mb-0.5 text-sm font-bold uppercase tracking-wide">
        Task {String(task.dayIndex).padStart(2, "0")}
      </p>
      <p
        className={cn(
          "mb-4 text-sm font-medium",
          isToday && !completed ? "text-accent-foreground" : "text-foreground",
        )}
      >
        {task.title}
      </p>
      <div
        className={cn(
          "mb-2 h-1 w-full overflow-hidden rounded-sm",
          isToday && !completed ? "bg-accent-foreground/30" : "bg-border",
        )}
      >
        <div
          className={cn(
            "h-full rounded-sm",
            completed
              ? "w-full bg-success"
              : isToday
                ? "w-0 bg-accent-foreground"
                : "w-0 bg-accent",
          )}
        />
      </div>
      <p className="text-sm font-semibold">
        {completed ? "Completed" : isToday ? "Today" : "Not started"}
      </p>
    </div>
  );
}

function taskDescription(task: ProgrammeTask): string | null {
  const output = task.outputDescription;

  if (typeof output === "string" && output.trim()) {
    return output.trim();
  }

  if (task.contentType) {
    return task.contentType;
  }

  return null;
}

function ChecklistRow({
  completed,
  task,
}: {
  completed: boolean;
  task: ProgrammeTask;
}) {
  const dayNumber = dayNumberOf(task);
  const description = taskDescription(task);

  return (
    <div
      className={cn(
        "flex items-start gap-5 rounded-3xl bg-surface p-6",
        completed && "bg-tint-green-soft",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">
          Day {dayNumber}
        </p>
        <p className="mb-2 text-base font-bold text-foreground">{task.title}</p>
        {description ? (
          <p className="text-sm leading-relaxed text-muted">{description}</p>
        ) : null}
      </div>
      <span
        className={cn(
          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-background",
          completed && "border-success bg-success text-accent-foreground shadow-[0_6px_16px_rgba(52,199,89,0.16)]",
        )}
      >
        {completed ? <Check aria-hidden className="size-4" strokeWidth={3} /> : null}
      </span>
    </div>
  );
}

function AchievementsPanel({ progress }: { progress: ChallengeProgress }) {
  const totalWeeks = Math.max(1, Math.ceil(progress.totalDays / 7));
  const completedWeeks = progress.hasStarted
    ? Math.min(totalWeeks, Math.floor(Math.max(progress.currentDay - 1, 0) / 7))
    : 0;
  const weekPercent = Math.round((completedWeeks / totalWeeks) * 100);
  const streak = progress.hasStarted ? Math.max(progress.currentDay - 1, 0) : 0;

  return (
    <div>
      <h2 className="mb-4 text-center text-2xl font-semibold leading-heading tracking-tight text-foreground">
        Your Progress:
      </h2>
      <div className="mb-8 grid grid-cols-1 justify-items-center gap-5 sm:grid-cols-3">
        <StatCard>
          <CalendarDays aria-hidden className="mb-4 size-12 text-foreground" />
          <p className="text-4xl font-extrabold leading-none text-foreground">
            {completedWeeks}/{totalWeeks}
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">Weeks</p>
          <p className="mb-4 text-sm text-muted">Completed</p>
          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-border">
            <div
              className="h-full rounded-sm bg-accent"
              style={{ width: `${weekPercent}%` }}
            />
          </div>
        </StatCard>
        <StatCard>
          <Flame aria-hidden className="mb-4 size-12 text-accent" />
          <p className="text-4xl font-extrabold leading-none text-foreground">
            {streak}
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">Task</p>
          <p className="text-sm text-muted">Completion</p>
          <p className="text-sm text-muted">Streaks</p>
        </StatCard>
        <StatCard>
          <ProgressRing percent={progress.progressPercent} />
          <p className="mt-4 text-sm font-semibold text-foreground">Current</p>
          <p className="text-sm text-muted">Challenge</p>
          <p className="text-sm text-muted">Completion</p>
        </StatCard>
      </div>
      <PotentialAchievements />
    </div>
  );
}

const HOW_IT_WORKS = [
  {
    title: "Daily Challenge Flow",
    body: "Unlock today's challenge, watch a short tutorial, then create and post using the prompt.",
  },
  {
    title: "Win Streaks & Rewards",
    body: "Every completed day builds your streak and moves you closer to the next badge.",
  },
  {
    title: "Reminders & Guidance",
    body: "Daily reminders, templates and tips keep you on track when you get stuck.",
  },
];

function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works-title" className="mb-12">
      <h2
        className="mb-5 text-2xl font-semibold tracking-tight text-foreground"
        id="how-it-works-title"
      >
        How the programme works
      </h2>
      <ol className="grid grid-cols-1 gap-4.5 md:grid-cols-3">
        {HOW_IT_WORKS.map((step, index) => (
          <li className="flex gap-4 rounded-xl bg-surface p-6" key={step.title}>
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-base font-extrabold text-accent-foreground"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="mb-1 text-base font-bold text-foreground">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// Badges a programme day can earn, in the order a new streak reaches them.
// Earned state is not served yet, so the first is shown as the next one up.
const POTENTIAL_BADGES = ["First Take", "Hat Trick", "Warming Up", "First Stretch", "First Step"];

function PotentialAchievements() {
  const badges = POTENTIAL_BADGES.map((name) =>
    badgeCatalogue.find((badge) => badge.name === name),
  ).filter((badge) => badge !== undefined);
  const [next, ...rest] = badges;

  if (!next) {
    return null;
  }

  return (
    <section
      aria-labelledby="potential-achievements-title"
      className="mb-12 rounded-2xl bg-surface p-7"
    >
      <h2
        className="mb-5 text-2xl font-semibold tracking-tight text-foreground"
        id="potential-achievements-title"
      >
        Potential Achievements
      </h2>
      <div className="flex flex-col gap-7 md:flex-row md:items-center">
        <div className="flex items-center gap-5 md:w-[40%]">
          <Image
            alt=""
            className="size-28 shrink-0 drop-shadow-[0_10px_22px_rgba(0,0,0,0.18)]"
            height={112}
            src={`/brand/badges/${next.image}`}
            width={112}
          />
          <div>
            <p className="text-2xs font-extrabold uppercase tracking-[0.1em] text-accent">
              Next possible badge
            </p>
            <p className="mt-1 text-xl font-bold text-foreground">{next.name}</p>
            <p className="mt-1 text-sm text-muted">{next.title}</p>
          </div>
        </div>
        <ul className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
          {rest.map((badge) => (
            <li className="flex flex-col items-center text-center" key={badge.name}>
              <Image
                alt=""
                className="size-20 opacity-90"
                height={80}
                src={`/brand/badges/${badge.image}`}
                width={80}
              />
              <p className="mt-2 text-sm font-semibold text-foreground">
                {badge.name}
              </p>
              <p className="text-xs text-muted">{badge.title}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  return (
    <div
      aria-label={`${percent} percent complete`}
      className="relative mb-1 flex size-16 items-center justify-center rounded-full border-[5px] border-border border-t-accent"
      role="img"
    >
      <span className="text-base font-extrabold text-foreground">{percent}%</span>
    </div>
  );
}

function StatCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex aspect-square w-full max-w-60 flex-col items-center justify-center rounded-2xl bg-surface px-6 py-8 text-center">
      {children}
    </div>
  );
}

function dayNumberOf(task: ProgrammeTask): number {
  return task.dayNumber ?? (task.weekIndex - 1) * 7 + task.dayIndex;
}
