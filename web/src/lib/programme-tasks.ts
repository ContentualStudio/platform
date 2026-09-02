import type { ProgrammeTask } from "@/schemas/programme-task.schema";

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

/** Pull plain checklist lines from authored Lexical-style instructions. */
export function checklistStepsFromTask(task: ProgrammeTask): string[] {
  const instructions = (task as Record<string, unknown>).instructions;
  const lines = extractRichTextLines(instructions);

  if (lines.length > 0) {
    return lines;
  }

  return [task.title];
}

function extractRichTextLines(value: unknown): string[] {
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
