"use client";

import { CalendarDays, Check, Clock, Flame, SlidersHorizontal, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ProgrammeFeatureIcon } from "@/components/challenge-setup/programme-feature-icon";
import { calendarWindow } from "@/lib/challenge-progress";
import type { ChallengeProgress } from "@/lib/challenge-progress";
import { coverForProgramme } from "@/lib/programme-cover";
import type { ProgramsTab } from "@/lib/programs";
import { cn } from "@/lib/utils";
import type { Programme } from "@/schemas/challenge-setup.schema";
import type { ProgrammeTask } from "@/schemas/programme-task.schema";

const TABS: { id: ProgramsTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "tasks", label: "Daily Tasks" },
  { id: "achievements", label: "Achievements" },
];

interface ProgramsViewProps {
  initialTab: ProgramsTab;
  programme: Programme;
  progress: ChallengeProgress;
  tasks: ProgrammeTask[];
}

export function ProgramsView({
  initialTab,
  programme,
  progress,
  tasks,
}: ProgramsViewProps) {
  const router = useRouter();
  const [tab, setTab] = useState<ProgramsTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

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
      <ProgramsTabNav onSelect={selectTab} tab={tab} />

      {tab === "overview" ? (
        <OverviewCard
          onLearnMore={() => selectTab("tasks")}
          programme={programme}
        />
      ) : null}
      {tab === "tasks" ? (
        <DailyTasksPanel
          programme={programme}
          progress={progress}
          tasks={tasks}
        />
      ) : null}
      {tab === "achievements" ? (
        <AchievementsPanel progress={progress} />
      ) : null}
    </div>
  );
}

function ProgramsTabNav({
  onSelect,
  tab,
}: {
  onSelect: (tab: ProgramsTab) => void;
  tab: ProgramsTab;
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
        {TABS.map((item, index) => {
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
        {/* The programme library: everything this user may start next. */}
        <Link
          className="whitespace-nowrap px-5 py-2.5 text-sm font-semibold text-accent transition-opacity hover:opacity-80"
          href="/programs/available"
        >
          Browse programmes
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
    <article className="mb-16 flex flex-col overflow-hidden rounded-[32px] bg-surface md:flex-row">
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
      <div className="flex w-full flex-col justify-center px-8 py-12 md:w-[65%] md:px-[52px]">
        <h2 className="mb-2 text-[40px] font-black leading-[1.15] tracking-tight text-foreground">
          {programme.title}
        </h2>
        <p className="mb-7 text-sm leading-normal text-muted">
          {programme.description}
        </p>
        <div className="mb-7 flex flex-wrap items-center gap-3">
          <button
            className="inline-flex h-10 w-[180px] items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background transition-opacity hover:opacity-85 dark:bg-accent dark:text-white"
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
            <p className="mb-1 text-[13px] font-normal uppercase tracking-[0.04em] text-muted">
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
              <span className="ml-2 text-[13px] text-muted">
                {programme.level}
              </span>
            </div>
          </div>
          <div>
            <p className="mb-1 text-[13px] font-normal uppercase tracking-[0.04em] text-muted">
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

function DailyTasksPanel({
  programme,
  progress,
  tasks,
}: {
  programme: Programme;
  progress: ChallengeProgress;
  tasks: ProgrammeTask[];
}) {
  const weekDays = calendarWindow(progress.days, progress.currentDay);
  const weekDayNumbers = new Set(
    weekDays.map((day) => day.dayNumber).filter(Boolean),
  );
  const gridTasks = tasks
    .filter((task) => weekDayNumbers.has(dayNumberOf(task)))
    .slice(0, 4);

  return (
    <div className="mx-auto w-full max-w-[1360px]">
      <div className="mb-9 flex items-center justify-between gap-6">
        <h2 className="text-[32px] font-extrabold leading-[1.15] tracking-[-0.02em] text-foreground">
          {programme.title}
        </h2>
        <button
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-[13px] font-medium text-muted opacity-50"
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
            <TaskTile key={task.id} progress={progress} task={task} />
          ))}
        </div>
      ) : (
        <p className="mb-8 text-base text-muted">
          Daily tasks will appear here once this week&apos;s programme content
          is available.
        </p>
      )}

      <h3 className="mb-4 text-[32px] font-semibold leading-[1.15] tracking-[-0.02em] text-foreground">
        Checklist:
      </h3>
      <div className="flex flex-col gap-4">
        {tasks.length === 0 ? (
          <p className="text-base text-muted">No tasks published yet.</p>
        ) : (
          tasks.map((task) => (
            <ChecklistRow key={task.id} progress={progress} task={task} />
          ))
        )}
      </div>
    </div>
  );
}

function TaskTile({
  task,
  progress,
}: {
  task: ProgrammeTask;
  progress: ChallengeProgress;
}) {
  const dayNumber = dayNumberOf(task);
  const calendarDay = progress.days[dayNumber - 1];
  const completed = calendarDay?.state === "elapsed";

  return (
    <div
      className={cn(
        "flex aspect-square w-full min-h-[250px] min-w-0 flex-col items-center justify-center rounded-[28px] px-6 py-8 text-center min-[1100px]:min-h-0",
        completed
          ? "bg-accent text-white"
          : "bg-surface text-foreground",
      )}
    >
      {completed ? (
        <span
          aria-hidden
          className="mb-3 flex size-9 items-center justify-center rounded-full bg-white/20"
        >
          <Check className="size-[18px]" strokeWidth={2.5} />
        </span>
      ) : null}
      <p className="text-[44px] font-extrabold leading-none">
        {calendarDay?.dayOfMonth ?? String(dayNumber).padStart(2, "0")}
      </p>
      <p
        className={cn(
          "mb-2 text-sm font-semibold uppercase tracking-[0.06em]",
          completed ? "opacity-80" : "text-muted",
        )}
      >
        {calendarDay?.weekdayLabel ?? `Day ${dayNumber}`}
      </p>
      <p
        className={cn(
          "mb-0.5 text-[13px] font-bold uppercase tracking-[0.08em]",
          completed ? "opacity-70" : "text-foreground",
        )}
      >
        Task {String(task.dayIndex).padStart(2, "0")}
      </p>
      <p
        className={cn(
          "mb-4 text-sm",
          completed ? "opacity-90" : "text-muted",
        )}
      >
        {task.title}
      </p>
      <div
        className={cn(
          "mb-2 h-1 w-full overflow-hidden rounded-sm",
          completed ? "bg-white/30" : "bg-border",
        )}
      >
        <div
          className={cn(
            "h-full rounded-sm",
            completed ? "w-full bg-white" : "w-0 bg-accent",
          )}
        />
      </div>
      <p
        className={cn(
          "text-[13px] font-semibold",
          completed ? "opacity-90" : "text-muted",
        )}
      >
        {completed ? "Completed" : "0%"}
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
  task,
  progress,
}: {
  task: ProgrammeTask;
  progress: ChallengeProgress;
}) {
  const dayNumber = dayNumberOf(task);
  const day = progress.days[dayNumber - 1];
  const completed = day?.state === "elapsed";
  const description = taskDescription(task);

  return (
    <div className="flex items-start gap-5 rounded-3xl bg-surface p-6">
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-bold uppercase tracking-[0.06em] text-muted">
          Day {dayNumber}
        </p>
        <p className="mb-2 text-base font-bold text-foreground">{task.title}</p>
        {description ? (
          <p className="text-[13px] leading-relaxed text-muted">{description}</p>
        ) : null}
      </div>
      <span
        className={cn(
          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-background",
          completed && "border-success bg-success text-white shadow-[0_6px_16px_rgba(52,199,89,0.16)]",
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
      <h2 className="mb-4 text-center text-2xl font-semibold leading-[1.15] tracking-[-0.02em] text-foreground">
        Your Progress:
      </h2>
      <div className="mb-8 grid grid-cols-1 justify-items-center gap-5 sm:grid-cols-3">
        <StatCard>
          <CalendarDays aria-hidden className="mb-4 size-12 text-foreground" />
          <p className="text-[32px] font-extrabold leading-none text-foreground">
            {completedWeeks}/{totalWeeks}
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">Weeks</p>
          <p className="mb-4 text-[13px] text-muted">Completed</p>
          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-border">
            <div
              className="h-full rounded-sm bg-accent"
              style={{ width: `${weekPercent}%` }}
            />
          </div>
        </StatCard>
        <StatCard>
          <Flame aria-hidden className="mb-4 size-12 text-accent" />
          <p className="text-[32px] font-extrabold leading-none text-foreground">
            {streak}
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">Task</p>
          <p className="text-[13px] text-muted">Completion</p>
          <p className="text-[13px] text-muted">Streaks</p>
        </StatCard>
        <StatCard>
          <ProgressRing percent={progress.progressPercent} />
          <p className="mt-4 text-sm font-semibold text-foreground">Current</p>
          <p className="text-[13px] text-muted">Challenge</p>
          <p className="text-[13px] text-muted">Completion</p>
        </StatCard>
      </div>
    </div>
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
    <div className="flex aspect-square w-full max-w-60 flex-col items-center justify-center rounded-[28px] bg-surface px-6 py-8 text-center">
      {children}
    </div>
  );
}

function dayNumberOf(task: ProgrammeTask): number {
  return task.dayNumber ?? (task.weekIndex - 1) * 7 + task.dayIndex;
}
