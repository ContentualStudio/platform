import { Inject, Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import type { Programme } from "../challenge-setup/programmes/programme-content";
import {
  PROGRAMME_CONTENT_READER,
  type ProgrammeContentReader,
} from "../challenge-setup/programmes/programme-content.repository";
import { tasksForEnrolment } from "../programme-enrolment/enrolment-tasks";
import type { ProgrammeEnrolmentStatus } from "../programme-enrolment/entities/programme-enrolment.entity";
import { ledgerKeyFor } from "../programme-enrolment/ledger-key";
import { ProgrammeEnrolmentService } from "../programme-enrolment/programme-enrolment.service";

// Completed only: a skipped day is the user choosing not to do it, and the
// percentage answers "how much of the programme did I do".
const SELECT_COMPLETED_PROGRESS_SQL = `
  SELECT "assignmentId"::text AS "ledgerKey", "taskId", "localDate"::text AS "localDate"
  FROM "programme_task_progress"
  WHERE "userId" = $1 AND "outcome" = 'completed'
`;

interface CompletedProgressRow {
  ledgerKey: string;
  taskId: string;
  localDate: string;
}

export interface ProgrammeHistoryEntry {
  readonly enrolmentId: string;
  readonly slug: string;
  /** Null when the programme is gone from the mirror; the UI labels it neutrally. */
  readonly title: string | null;
  readonly track: string | null;
  readonly status: ProgrammeEnrolmentStatus;
  readonly startedAt: string;
  /** When the journey ended — completed or abandoned. Null while in progress. */
  readonly endedAt: string | null;
  readonly durationDays: number;
  readonly completedDays: number;
  /** Whole number, 0–100: completed days over the programme's duration. */
  readonly completionPercent: number;
}

export interface ProgrammeHistory {
  readonly inProgress: ProgrammeHistoryEntry[];
  readonly past: ProgrammeHistoryEntry[];
}

/**
 * Every programme a user has started, with how much of each they did.
 *
 * Read-only: nothing here resumes, restarts or re-enrols. Progress is matched
 * to a journey by its ledger key, not by programme, so running the same
 * programme twice shows two entries with their own percentages.
 */
@Injectable()
export class ProgrammeHistoryService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly enrolments: ProgrammeEnrolmentService,
    @Inject(PROGRAMME_CONTENT_READER)
    private readonly contentReader: ProgrammeContentReader,
  ) {}

  async forUser(user: AuthenticatedUser): Promise<ProgrammeHistory> {
    const [enrolments, progress] = await Promise.all([
      this.enrolments.listForUser(user.id),
      this.dataSource.query<CompletedProgressRow[]>(SELECT_COMPLETED_PROGRESS_SQL, [
        user.id,
      ]),
    ]);

    const progressByLedgerKey = groupBy(progress, (row) => row.ledgerKey);
    // The current name, not the version the journey ran: history names what
    // the programme is called now. A missing row is not an error.
    const programmes = new Map<string, Promise<Programme | undefined>>();
    const taskDays = new Map<string, Promise<Map<string, number>>>();

    const entries = await Promise.all(
      enrolments.map(async (enrolment) => {
        const [programme, dayByTask] = await Promise.all([
          memo(programmes, enrolment.programmeSlug, () =>
            this.contentReader.findProgramme(enrolment.programmeSlug),
          ),
          // Day numbers come from the content the journey actually ran, so a
          // republished programme with reordered days does not shift old
          // progress.
          memo(taskDays, enrolment.programmeVersionId ?? enrolment.programmeSlug, async () =>
            dayNumbersByTask(await tasksForEnrolment(this.contentReader, enrolment)),
          ),
        ]);

        const completedDays = countCompletedDays(
          progressByLedgerKey.get(ledgerKeyFor(enrolment)) ?? [],
          dayByTask,
        );
        const endedAt = enrolment.completedAt ?? enrolment.abandonedAt;

        return {
          enrolmentId: enrolment.id,
          slug: enrolment.programmeSlug,
          title: programme?.title ?? null,
          track: programme?.track ?? null,
          status: enrolment.status,
          startedAt: new Date(enrolment.startedAt).toISOString(),
          endedAt: endedAt ? new Date(endedAt).toISOString() : null,
          durationDays: enrolment.durationDays,
          completedDays,
          completionPercent: completionPercent(
            completedDays,
            enrolment.durationDays,
          ),
        } satisfies ProgrammeHistoryEntry;
      }),
    );

    // Only a journey that has ended is past; anything else — including any
    // future non-ended status such as paused — reads as in progress.
    return {
      inProgress: entries.filter((entry) => !hasEnded(entry.status)),
      past: entries.filter((entry) => hasEnded(entry.status)),
    };
  }
}

function hasEnded(status: ProgrammeEnrolmentStatus): boolean {
  return status === "completed" || status === "abandoned";
}

function dayNumbersByTask(
  tasks: readonly { id: string; dayNumber?: number }[],
): Map<string, number> {
  return new Map(
    tasks.flatMap((task) =>
      task.dayNumber === undefined ? [] : [[task.id, task.dayNumber] as const],
    ),
  );
}

/**
 * A day counts only once every one of its tasks is completed. A completed task
 * the journey's content no longer carries cannot show its day was finished,
 * so it does not count.
 */
export function countCompletedDays(
  rows: readonly CompletedProgressRow[],
  dayByTask: ReadonlyMap<string, number>,
): number {
  const tasksPerDay = new Map<number, number>();
  for (const day of dayByTask.values()) {
    tasksPerDay.set(day, (tasksPerDay.get(day) ?? 0) + 1);
  }

  // Distinct task ids: the same task completed on two dates is still one task.
  const doneByDay = new Map<number, Set<string>>();
  for (const row of rows) {
    const day = dayByTask.get(row.taskId);

    if (day !== undefined) {
      doneByDay.set(day, (doneByDay.get(day) ?? new Set()).add(row.taskId));
    }
  }

  let completed = 0;
  for (const [day, done] of doneByDay) {
    if (done.size === tasksPerDay.get(day)) {
      completed += 1;
    }
  }

  return completed;
}

export function completionPercent(
  completedDays: number,
  durationDays: number,
): number {
  if (durationDays <= 0) {
    return 0;
  }

  return Math.min(100, Math.round((completedDays / durationDays) * 100));
}

function groupBy<T>(rows: readonly T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();

  for (const row of rows) {
    const groupKey = key(row);
    groups.set(groupKey, [...(groups.get(groupKey) ?? []), row]);
  }

  return groups;
}

// Two journeys on the same programme share one content read.
function memo<T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>): Promise<T> {
  let cached = cache.get(key);

  if (!cached) {
    cached = load();
    cache.set(key, cached);
  }

  return cached;
}
