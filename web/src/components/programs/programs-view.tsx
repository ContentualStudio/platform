"use client";

import { CalendarDays, Check, Clock, Flame, Star } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ProgrammeFeatureIcon } from "@/components/challenge-setup/programme-feature-icon";
import { Button } from "@/components/ui/button";
import type { ChallengeProgress } from "@/lib/challenge-progress";
import { coverForProgramme } from "@/lib/programme-cover";
import { cn } from "@/lib/utils";
import type { Programme } from "@/schemas/challenge-setup.schema";
import type { ProgrammeTask } from "@/schemas/programme-task.schema";

export type ProgramsTab = "overview" | "tasks" | "achievements";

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

  function selectTab(next: ProgramsTab) {
    setTab(next);
    const query = next === "overview" ? "/programs" : `/programs?tab=${next}`;
    router.replace(query, { scroll: false });
  }

  return (
    <main className="w-full">
      <div
        aria-label="Program sections"
        className="mb-4 flex gap-0 border-b border-border"
        role="tablist"
      >
        {TABS.map((item) => {
          const selected = tab === item.id;

          return (
            <button
              aria-selected={selected}
              className={cn(
                "relative px-5 py-2.5 text-sm font-semibold transition-colors",
                selected ? "text-foreground" : "text-muted hover:text-foreground",
              )}
              key={item.id}
              onClick={() => selectTab(item.id)}
              role="tab"
              type="button"
            >
              {item.label}
              {selected ? (
                <span className="absolute inset-x-0 -bottom-px h-0.5 bg-accent" />
              ) : null}
            </button>
          );
        })}
      </div>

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
    </main>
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
    <article className="flex flex-col overflow-hidden rounded-2xl bg-surface md:flex-row">
      <div className="relative min-h-90 w-full md:w-[35%]">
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
        <h2 className="mb-2 text-5xl font-black leading-snug tracking-tight text-foreground">
          {programme.title}
        </h2>
        <p className="mb-7 text-sm leading-relaxed text-muted-foreground">
          {programme.description}
        </p>
        <Button className="mb-7 min-h-10 w-45" onClick={onLearnMore} size="sm">
          Learn More
        </Button>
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
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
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
              <span className="ml-2 text-sm text-muted-foreground">
                {programme.level}
              </span>
            </div>
          </div>
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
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
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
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
  const currentWeek = Math.max(1, Math.ceil(progress.currentDay / 7));
  const weekTasks = tasks.filter((task) => task.weekIndex === currentWeek);
  const gridTasks = weekTasks.slice(0, 4);

  return (
    <div>
      <div className="mb-16 flex items-center justify-between gap-4">
        <h2 className="text-4xl font-extrabold tracking-tight text-foreground">
          {programme.title}
        </h2>
      </div>

      {gridTasks.length > 0 ? (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {gridTasks.map((task) => (
            <TaskTile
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

      <h3 className="mb-4 text-4xl font-semibold tracking-tight text-foreground">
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
  const active = calendarDay?.state === "active";

  return (
    <div
      className={cn(
        "flex aspect-square w-full flex-col items-center justify-center rounded-2xl p-8 text-center",
        active
          ? "bg-accent text-accent-foreground"
          : "bg-surface text-foreground",
      )}
    >
      <p className="text-5xl font-extrabold leading-none">
        {calendarDay?.dayOfMonth ?? String(dayNumber).padStart(2, "0")}
      </p>
      <p
        className={cn(
          "mb-2 text-sm font-semibold uppercase tracking-wide",
          active ? "opacity-80" : "text-muted",
        )}
      >
        {calendarDay?.weekdayLabel ?? `Day ${dayNumber}`}
      </p>
      <p className="mb-0.5 text-xs font-bold uppercase tracking-wide">
        Task {String(task.dayIndex).padStart(2, "0")}
      </p>
      <p className={cn("mb-4 text-sm", active ? "opacity-90" : "text-muted")}>
        {task.title}
      </p>
      <div
        className={cn(
          "mb-2 h-1 w-full overflow-hidden rounded-full",
          active ? "bg-accent-foreground/30" : "bg-border",
        )}
      >
        <div
          className={cn("h-full rounded-full", active ? "bg-accent-foreground" : "bg-accent")}
          style={{ width: active ? "20%" : "0%" }}
        />
      </div>
      <p className={cn("text-sm font-semibold", active ? "opacity-90" : "text-muted")}>
        {active ? "Today" : "0%"}
      </p>
    </div>
  );
}

function ChecklistRow({
  task,
  progress,
}: {
  task: ProgrammeTask;
  progress: ChallengeProgress;
}) {
  const dayNumber = dayNumberOf(task);
  const active = progress.days[dayNumber - 1]?.state === "active";

  return (
    <div className="flex items-start gap-5 rounded-3xl bg-surface p-6">
      <div className="flex-1">
        <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">
          Day {dayNumber}
        </p>
        <p className="mb-2 text-base font-bold text-foreground">{task.title}</p>
        <p className="text-sm leading-relaxed text-muted">
          {task.contentType}
        </p>
      </div>
      <span
        className={cn(
          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
          active ? "bg-accent text-accent-foreground" : "border-2 border-border",
        )}
      >
        {active ? <Check aria-hidden className="size-4" strokeWidth={3} /> : null}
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
  const streak = progress.hasStarted ? progress.currentDay : 0;

  return (
    <div>
      <h2 className="mb-4 text-center text-2xl font-semibold tracking-tight text-foreground">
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
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-accent"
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
          <p className="mb-4 text-4xl font-extrabold leading-none text-foreground">
            {progress.progressPercent}%
          </p>
          <p className="text-sm font-semibold text-foreground">Current</p>
          <p className="text-sm text-muted">Challenge</p>
          <p className="text-sm text-muted">Completion</p>
        </StatCard>
      </div>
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
