import type { ProgrammeTask, ProgrammeTaskProgress } from "@/schemas/programme-task.schema";
import { MS_PER_DAY, type ChallengeDay } from "./challenge-progress";

export function dayNumberOf(task: ProgrammeTask): number {
  return task.dayNumber ?? (task.weekIndex - 1) * 7 + task.dayIndex;
}

export function taskForDay(
  tasks: ProgrammeTask[],
  dayNumber: number,
): ProgrammeTask | undefined {
  const dayTasks = tasks
    .filter((task) => dayNumberOf(task) === dayNumber)
    .sort(
      (left, right) =>
        Number(left.orderWithinDay ?? 0) - Number(right.orderWithinDay ?? 0),
    );

  return dayTasks[0];
}

export function nextTaskForDay(
  tasks: ProgrammeTask[],
  dayNumber: number,
): ProgrammeTask | undefined {
  return taskForDay(tasks, dayNumber + 1);
}

/** Count consecutive calendar days with recorded completions in this assignment. */
export function completedTaskStreak(
  records: ProgrammeTaskProgress[],
  today: string,
): number {
  const completedDates = new Set(
    records
      .filter((record) => record.outcome === "completed")
      .map((record) => record.localDate),
  );
  // A user still has today to log a completion before a streak is broken.
  const start = Date.parse(today) - (completedDates.has(today) ? 0 : MS_PER_DAY);
  let date = new Date(start);
  let length = 0;
  while (completedDates.has(date.toISOString().slice(0, 10))) {
    length++;
    date = new Date(date.getTime() - MS_PER_DAY);
  }
  return length;
}

export function taskInstructions(value: unknown): { info: string[]; steps: string[] } {
  const info: string[] = [];
  const steps: string[] = [];
  if (typeof value === "string") {
    for (const line of richTextLines(value)) {
      const item = /^\d+[.)]\s+(.+)$/.exec(line);
      if (item) steps.push(item[1]);
      else info.push(line);
    }
    return { info, steps };
  }

  const children = (value as { root?: { children?: unknown[] } } | null)
    ?.root?.children;
  if (!Array.isArray(children)) return { info, steps };

  for (const child of children) {
    const node = child as { type?: string; listType?: string; tag?: string; children?: unknown[] } | null;
    if (node?.type === "list" && (node.listType === "number" || node.tag === "ol")) {
      for (const item of node.children ?? []) {
        const text = nodeText(item).trim();
        if (text) steps.push(text);
      }
    } else {
      const text = nodeText(child).trim();
      if (text) info.push(text);
    }
  }
  return { info, steps };
}

/**
 * Authored rich text as plain lines. Payload hands these fields over as
 * Lexical trees, but the mirror has carried plain strings in the past, so both
 * are read and anything else collapses to no lines at all.
 */
export function richTextLines(value: unknown): string[] {
  if (typeof value === "string") {
    return value
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }

  if (!value || typeof value !== "object") {
    return [];
  }

  const root = (value as { root?: { children?: unknown[] } }).root;

  if (!root?.children) {
    return [];
  }

  const lines: string[] = [];

  for (const child of root.children) {
    const text = nodeText(child).trim();

    if (text) {
      lines.push(text);
    }
  }

  return lines;
}

function nodeText(node: unknown): string {
  if (!node || typeof node !== "object") {
    return "";
  }

  const record = node as { text?: string; children?: unknown[] };

  if (typeof record.text === "string") {
    return record.text;
  }

  if (!Array.isArray(record.children)) {
    return "";
  }

  return record.children.map(nodeText).join("");
}

/** The same authored rich text as one paragraph. */
export function richTextText(value: unknown): string {
  return richTextLines(value).join(" ").trim();
}

/**
 * What the daily task card says when the day carries no task. A programme with
 * authored tasks and a gap on this day is a rest day and says so; a programme
 * with no tasks at all is content that has not landed yet, which is a
 * different thing to tell someone who is wondering what is broken.
 */
export function dailyTaskEmptyState(
  state: ChallengeDay["state"],
  hasAuthoredTasks: boolean,
): { title: string; body: string } {
  if (!hasAuthoredTasks) {
    return {
      title: "No task scheduled",
      body: "Tasks for this day will appear once programme content is available.",
    };
  }

  if (state === "upcoming") {
    return {
      title: "Nothing scheduled",
      body: "This day has no task. The next one is waiting further along your programme.",
    };
  }

  return {
    title: "Rest day",
    body: "There is nothing to do today. Your programme picks up again tomorrow - no streak lost, nothing to log.",
  };
}
