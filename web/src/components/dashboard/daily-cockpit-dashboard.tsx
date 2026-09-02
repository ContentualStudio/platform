"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CircleCheck,
  CircleX,
  Clock,
  Flame,
} from "lucide-react";
import {
  completeProgrammeTaskAction,
  skipProgrammeTaskAction,
} from "@/actions/programme-tasks";
import { WeeklyMomentumCard } from "@/components/dashboard/weekly-momentum-card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  calendarWindow,
  type ChallengeDay,
  type ChallengeProgress,
} from "@/lib/challenge-progress";
import {
  checklistStepsFromTask,
  dayNumberOf,
  nextTaskForDay,
  taskForDay,
} from "@/lib/programme-tasks";
import { cn } from "@/lib/utils";
import type { ProgrammeTask } from "@/schemas/programme-task.schema";

interface DailyCockpitDashboardProps {
  firstName: string;
  programmeTitle: string;
  programmeDescription: string;
  progress: ChallengeProgress;
  tasks: ProgrammeTask[];
}

type Outcome = "completed" | "skipped";

interface SavedCheckIn {
  outcome: Outcome;
  reflection: string;
}

export function DailyCockpitDashboard({
  firstName,
  programmeTitle,
  programmeDescription,
  progress,
  tasks,
}: DailyCockpitDashboardProps) {
  const [selectedDay, setSelectedDay] = React.useState(
    progress.currentDay || 1,
  );
  const selectedCalendarDay = progress.days[selectedDay - 1];
  const selectedTask = taskForDay(tasks, selectedDay);
  const steps = selectedTask ? checklistStepsFromTask(selectedTask) : [];
  const [checkedSteps, setCheckedSteps] = React.useState<boolean[]>([]);
  const [outcome, setOutcome] = React.useState<Outcome | null>(null);
  const [reflection, setReflection] = React.useState("");
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [isCelebrating, setIsCelebrating] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [savedCheckIn, setSavedCheckIn] = React.useState<SavedCheckIn | null>(
    null,
  );

  const visibleDays = calendarWindow(progress.days, selectedDay);
  const nextTask = nextTaskForDay(tasks, selectedDay);
  const stepCount = checkedSteps.filter(Boolean).length;
  const stepProgress =
    steps.length > 0 ? Math.round((stepCount / steps.length) * 100) : 0;
  const dayState = selectedCalendarDay?.state ?? "upcoming";
  const canInteract = dayState === "active" && Boolean(selectedTask);
  const streakDays = Math.max(0, progress.currentDay - 1);

  React.useEffect(() => {
    if (!selectedTask) {
      setCheckedSteps([]);
      setOutcome(null);
      setReflection("");
      setSavedCheckIn(null);
      setFeedback(null);
      return;
    }

    setCheckedSteps(readChecklist(selectedTask.id, steps.length));
    const saved = readCheckIn(selectedTask.id);
    setSavedCheckIn(saved);
    setOutcome(saved?.outcome ?? null);
    setReflection(saved?.reflection ?? "");
    setFeedback(saved ? savedFeedbackCopy(saved.outcome) : null);
  }, [selectedTask, steps.length]);

  async function saveActivity() {
    if (!selectedTask || !outcome || isSaving) {
      return;
    }

    setIsSaving(true);

    const action =
      outcome === "completed"
        ? completeProgrammeTaskAction
        : skipProgrammeTaskAction;
    const result = await action({ taskId: selectedTask.id });

    setIsSaving(false);

    if (!result.ok) {
      setFeedback(result.message);
      return;
    }

    const saved: SavedCheckIn = { outcome, reflection };
    writeCheckIn(selectedTask.id, saved);
    setSavedCheckIn(saved);

    if (outcome === "completed") {
      setIsCelebrating(true);
      window.setTimeout(() => setIsCelebrating(false), 820);
    }

    setFeedback(savedFeedbackCopy(outcome));
  }

  function toggleStep(index: number) {
    if (!selectedTask || !canInteract) {
      return;
    }

    setCheckedSteps((current) => {
      const next = [...current];
      next[index] = !next[index];
      writeChecklist(selectedTask.id, next);
      return next;
    });
  }

  function selectOutcome(next: Outcome) {
    if (!canInteract) {
      return;
    }

    setOutcome(next);
    setFeedback("Save activity to record today's outcome.");
  }

  return (
    <main className="w-full">
      <div className="mb-6">
        <p className="text-sm font-medium text-muted">
          {formatTodayLabel(selectedCalendarDay)}
        </p>
        <h1 className="text-3xl font-black tracking-tight text-foreground sm:text-4xl">
          {greeting()}, {firstName}
        </h1>
      </div>

      <section
        aria-label="This week's programme activity"
        className="mb-6 grid grid-cols-7 gap-1 rounded-3xl bg-surface p-2 sm:gap-2 sm:p-3"
      >
        {visibleDays.map((day) => (
          <DayButton
            day={day}
            key={day.date}
            onSelect={() => setSelectedDay(day.dayNumber)}
            selected={day.dayNumber === selectedDay}
          />
        ))}
      </section>

      <section
        aria-label="Your current programme status"
        className="mb-6 grid gap-2 sm:grid-cols-3"
      >
        <StatusPill
          icon={CalendarDays}
          label="Current programme"
          value={`Day ${progress.currentDay} of ${progress.totalDays}`}
        />
        <StatusPill
          icon={Flame}
          label="Current rhythm"
          value={`${streakDays} day streak`}
        />
        <StatusPill
          icon={Clock}
          label={programmeTitle}
          value={`${progress.progressPercent}% complete`}
        />
      </section>

      <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(320px,0.88fr)]">
        <section
          aria-labelledby="today-task-title"
          className="rounded-4xl bg-surface p-6 sm:p-8"
        >
          <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-accent">
            Today&apos;s task
          </p>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2
                className="text-3xl font-black leading-tight tracking-tight text-foreground"
                id="today-task-title"
              >
                {selectedTask?.title ?? "No task scheduled"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {selectedTask
                  ? taskDescription(selectedTask, programmeDescription)
                  : "Tasks for this day will appear once programme content is available."}
              </p>
            </div>
            <TaskStateBadge
              outcome={savedCheckIn?.outcome ?? null}
              state={dayState}
            />
          </div>

          {steps.length > 0 ? (
            <>
              <div className="mb-2 flex justify-between text-xs font-semibold text-muted">
                <span>
                  {stepCount} of {steps.length} steps complete
                </span>
                {typeof (selectedTask as Record<string, unknown>)
                  .timeEstimateMinutes === "number" ? (
                  <span>
                    About{" "}
                    {
                      (selectedTask as Record<string, unknown>)
                        .timeEstimateMinutes as number
                    }{" "}
                    min
                  </span>
                ) : null}
              </div>
              <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-300"
                  style={{ width: `${stepProgress}%` }}
                />
              </div>
              <div
                aria-label="Task checklist"
                className="mb-6 grid gap-2 sm:grid-cols-2"
              >
                {steps.map((step, index) => {
                  const complete = checkedSteps[index] ?? false;

                  return (
                    <button
                      aria-pressed={complete}
                      className={cn(
                        "flex items-center gap-2.5 rounded-2xl bg-background px-3 py-3 text-left text-xs font-semibold transition-colors",
                        complete
                          ? "text-foreground"
                          : "text-muted hover:text-foreground",
                        !canInteract && "cursor-default opacity-70",
                      )}
                      disabled={!canInteract}
                      key={step}
                      onClick={() => toggleStep(index)}
                      type="button"
                    >
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface",
                          complete &&
                            "border-success bg-success text-primary-foreground",
                        )}
                      >
                        {complete ? (
                          <Check aria-hidden className="size-3.5" strokeWidth={3} />
                        ) : null}
                      </span>
                      {step}
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}

          <Button
            asChild
            className="rounded-full bg-accent text-accent-foreground hover:opacity-90"
          >
            <Link href="/programs?tab=tasks">
              Open daily task
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </Button>
        </section>

        <section
          aria-labelledby="daily-checkin-title"
          className={cn(
            "relative overflow-hidden rounded-4xl bg-surface p-6 sm:p-8",
            isCelebrating && "motion-safe:animate-[pulse_720ms_ease-out_1]",
          )}
        >
          {isCelebrating ? (
            <div
              aria-hidden
              className="pointer-events-none absolute right-5 top-5 flex size-14 items-center justify-center rounded-full bg-success text-primary-foreground shadow-soft"
            >
              <Check className="size-5" strokeWidth={2.8} />
            </div>
          ) : null}
          <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-accent">
            Daily check-in
          </p>
          <h2
            className="text-3xl font-black leading-tight tracking-tight text-foreground"
            id="daily-checkin-title"
          >
            Log activity
          </h2>
          <p className="mt-2 text-sm text-muted">
            How did today&apos;s task go?
          </p>

          <div
            aria-label="Choose an activity outcome"
            className="my-4 grid grid-cols-2 gap-2"
            role="group"
          >
            <OutcomeButton
              active={outcome === "completed"}
              disabled={!canInteract}
              icon={CircleCheck}
              label="Completed"
              onClick={() => selectOutcome("completed")}
            />
            <OutcomeButton
              active={outcome === "skipped"}
              disabled={!canInteract}
              icon={CircleX}
              label="Skipped"
              onClick={() => selectOutcome("skipped")}
            />
          </div>

          <label
            className="mb-2 block text-xs font-bold text-muted"
            htmlFor="daily-reflection"
          >
            Quick reflection <span className="font-medium">(optional)</span>
          </label>
          <textarea
            className="min-h-15 w-full resize-y rounded-2xl border border-border bg-background px-3.5 py-3 text-xs text-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/10"
            disabled={!canInteract}
            id="daily-reflection"
            maxLength={180}
            onChange={(event) => setReflection(event.target.value)}
            placeholder="Anything you want to remember for tomorrow?"
            value={reflection}
          />

          <Button
            className="mt-3 w-full rounded-full"
            disabled={!canInteract || !outcome || isSaving}
            onClick={() => void saveActivity()}
            type="button"
          >
            {isSaving ? <Spinner className="size-4" /> : null}
            Save activity
          </Button>

          <p
            aria-live="polite"
            className={cn(
              "mt-3 min-h-4 text-xs font-semibold",
              savedCheckIn ? "text-success" : "text-muted",
            )}
            role="status"
          >
            {feedback ??
              (canInteract
                ? "Choose an outcome to log today's task."
                : "Check-in opens on your active programme day.")}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-border pt-5">
            <MiniStat
              icon={Flame}
              label="Current streak"
              value={`${streakDays} days`}
            />
            <MiniStat
              icon={Clock}
              label="Challenge progress"
              value={`${progress.progressPercent}%`}
            />
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.12fr_0.88fr]">
        <section className="flex min-h-32 items-center justify-between gap-4 rounded-4xl bg-surface px-6 py-5">
          <div>
            <p className="text-2xs font-extrabold uppercase tracking-widest text-muted">
              Up next
            </p>
            <p className="mt-1 text-xl font-extrabold tracking-tight text-foreground">
              {nextTask?.title ?? "Programme complete"}
            </p>
            <p className="mt-1 text-xs text-muted">
              {nextTask
                ? `Unlocks on day ${dayNumberOf(nextTask)}`
                : "You have reached the final day."}
            </p>
          </div>
          {nextTask ? (
            <Button
              aria-label="Preview next task"
              className="size-11 shrink-0 rounded-full"
              onClick={() => setSelectedDay(dayNumberOf(nextTask))}
              size="icon"
              type="button"
              variant="outline"
            >
              <ArrowRight aria-hidden className="size-4" />
            </Button>
          ) : null}
        </section>

        <WeeklyMomentumCard />
      </div>
    </main>
  );
}

function DayButton({
  day,
  selected,
  onSelect,
}: {
  day: ChallengeDay;
  selected: boolean;
  onSelect: () => void;
}) {
  const statusLabel =
    day.state === "active"
      ? "Today"
      : day.state === "elapsed"
        ? "Done"
        : day.state === "completed"
          ? "Done"
          : "Rest";

  return (
    <button
      aria-current={selected ? "date" : undefined}
      aria-label={`${day.weekdayLabel} ${day.dayOfMonth}, day ${day.dayNumber}`}
      className={cn(
        "flex h-14 flex-col items-center justify-center rounded-2xl px-1 text-center transition-colors sm:h-16",
        selected
          ? "bg-accent text-accent-foreground"
          : day.state === "elapsed"
            ? "bg-background text-foreground"
            : "bg-background text-muted hover:text-foreground",
      )}
      onClick={onSelect}
      type="button"
    >
      <span className="text-2xs font-extrabold uppercase">{day.weekdayLabel}</span>
      <span className="text-lg font-bold leading-none">{day.dayOfMonth}</span>
      <span className="hidden text-2xs font-extrabold uppercase sm:inline">
        {statusLabel}
      </span>
    </button>
  );
}

function StatusPill({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-3xl border border-border bg-background px-3.5 py-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-surface text-accent">
        <Icon aria-hidden className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-foreground">{value}</p>
        <p className="text-2xs text-muted">{label}</p>
      </div>
    </div>
  );
}

function TaskStateBadge({
  state,
  outcome,
}: {
  state: ChallengeDay["state"];
  outcome: Outcome | null;
}) {
  if (outcome === "completed") {
    return (
      <span className="rounded-full bg-success/15 px-3 py-2 text-2xs font-extrabold uppercase text-success">
        Logged
      </span>
    );
  }

  if (outcome === "skipped") {
    return (
      <span className="rounded-full bg-control px-3 py-2 text-2xs font-extrabold uppercase text-muted">
        Skipped
      </span>
    );
  }

  return (
    <span className="rounded-full bg-background px-3 py-2 text-2xs font-extrabold uppercase text-muted">
      {state === "active"
        ? "In progress"
        : state === "upcoming"
          ? "Upcoming"
          : "Complete"}
    </span>
  );
}

function OutcomeButton({
  active,
  disabled,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  icon: typeof CircleCheck;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl border border-border bg-background text-xs font-bold transition-colors",
        active && "border-accent bg-accent/10 text-accent",
        disabled && "cursor-not-allowed opacity-60",
      )}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Icon aria-hidden className="size-5" />
      {label}
    </button>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Flame;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-background px-3 py-3">
      <Icon aria-hidden className="size-5 shrink-0 text-accent" />
      <div>
        <p className="text-lg font-extrabold leading-none text-foreground">
          {value}
        </p>
        <p className="mt-1 text-2xs font-bold uppercase text-muted">{label}</p>
      </div>
    </div>
  );
}

function greeting() {
  const hour = new Date().getHours();

  if (hour < 12) {
    return "Good Morning";
  }

  if (hour < 18) {
    return "Good Afternoon";
  }

  return "Good Evening";
}

function formatTodayLabel(day: ChallengeDay | undefined) {
  if (!day) {
    return "Today";
  }

  const date = new Date(`${day.date}T12:00:00Z`);

  return `Today — ${new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date)}`;
}

function taskDescription(task: ProgrammeTask, fallback: string) {
  const output = (task as Record<string, unknown>).outputDescription;

  if (typeof output === "string" && output.trim()) {
    return output;
  }

  return fallback;
}

function savedFeedbackCopy(outcome: Outcome) {
  return outcome === "completed"
    ? "Activity saved. Nice work today."
    : "Activity saved. Tomorrow is a fresh start.";
}

function readChecklist(taskId: string, length: number): boolean[] {
  if (typeof window === "undefined") {
    return Array.from({ length }, () => false);
  }

  try {
    const raw = window.localStorage.getItem(`contentual:dashboard:checklist:${taskId}`);
    const parsed = raw ? (JSON.parse(raw) as boolean[]) : [];

    return Array.from({ length }, (_, index) => Boolean(parsed[index]));
  } catch {
    return Array.from({ length }, () => false);
  }
}

function writeChecklist(taskId: string, values: boolean[]) {
  window.localStorage.setItem(
    `contentual:dashboard:checklist:${taskId}`,
    JSON.stringify(values),
  );
}

function readCheckIn(taskId: string): SavedCheckIn | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(`contentual:dashboard:checkin:${taskId}`);
    return raw ? (JSON.parse(raw) as SavedCheckIn) : null;
  } catch {
    return null;
  }
}

function writeCheckIn(taskId: string, value: SavedCheckIn) {
  window.localStorage.setItem(
    `contentual:dashboard:checkin:${taskId}`,
    JSON.stringify(value),
  );
}
