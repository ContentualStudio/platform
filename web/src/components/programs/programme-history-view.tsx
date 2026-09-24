import Link from "next/link";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatHistoryDate,
  historyStatusLabel,
  historyTitle,
} from "@/lib/programme-history";
import { cn } from "@/lib/utils";
import type {
  ProgrammeHistory,
  ProgrammeHistoryEntry,
} from "@/schemas/programme-history.schema";

interface ProgrammeHistoryViewProps {
  history: ProgrammeHistory;
  timezone: string | null;
}

/**
 * Read-only: nothing here resumes, restarts or re-enrols, and rows are not
 * links — there is no programme detail view.
 */
export function ProgrammeHistoryView({ history, timezone }: ProgrammeHistoryViewProps) {
  const isEmpty = history.inProgress.length === 0 && history.past.length === 0;

  return (
    <main className="w-full pb-14">
      <header className="mb-6">
        <p className="mb-2 text-xs font-extrabold uppercase text-accent">Your journey</p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Programme history
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-loose text-muted">
          Every programme you have started, and how much of each you completed.
        </p>
      </header>

      {isEmpty ? (
        <EmptyHistory />
      ) : (
        <div className="flex flex-col gap-8">
          <HistorySection
            entries={history.inProgress}
            id="history-in-progress"
            timezone={timezone}
            title="In progress"
          />
          <HistorySection
            entries={history.past}
            id="history-past"
            timezone={timezone}
            title="Past"
          />
        </div>
      )}
    </main>
  );
}

function HistorySection({
  entries,
  id,
  timezone,
  title,
}: {
  entries: ProgrammeHistoryEntry[];
  id: string;
  timezone: string | null;
  title: string;
}) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby={id}>
      <h2 className="mb-3 text-xl font-bold tracking-tight text-foreground" id={id}>
        {title}
      </h2>
      <ul className="flex flex-col gap-3">
        {entries.map((entry) => (
          <HistoryEntry entry={entry} key={entry.enrolmentId} timezone={timezone} />
        ))}
      </ul>
    </section>
  );
}

function HistoryEntry({
  entry,
  timezone,
}: {
  entry: ProgrammeHistoryEntry;
  timezone: string | null;
}) {
  const active = entry.status === "active";
  const title = historyTitle(entry);

  return (
    <li className="rounded-2xl bg-surface p-6">
      <div className="flex flex-col gap-4 min-[560px]:flex-row min-[560px]:items-center min-[560px]:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full px-3 py-1.5 text-2xs font-extrabold uppercase",
                active ? "bg-accent/12 text-accent" : "bg-background text-muted",
              )}
            >
              {historyStatusLabel(entry)}
            </span>
            {entry.track ? (
              <span className="rounded-full bg-background px-3 py-1.5 text-2xs font-bold text-muted">
                {entry.track}
              </span>
            ) : null}
          </div>
          <h3
            className={cn(
              "text-lg font-bold tracking-tight",
              entry.title ? "text-foreground" : "text-muted",
            )}
          >
            {title}
          </h3>
          <p className="mt-1 text-sm text-muted">
            Started {formatHistoryDate(entry.startedAt, timezone)}
            {entry.endedAt ? (
              <>
                {" · "}
                {entry.status === "completed" ? "Completed" : "Ended"}{" "}
                {formatHistoryDate(entry.endedAt, timezone)}
              </>
            ) : null}
          </p>
        </div>

        <CompletionMeter entry={entry} />
      </div>
    </li>
  );
}

function CompletionMeter({ entry }: { entry: ProgrammeHistoryEntry }) {
  return (
    <div className="w-40">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-extrabold tracking-tight text-foreground">
          {entry.completionPercent}%
        </span>
        <span className="text-2xs font-medium text-muted">
          {entry.completedDays} of {entry.durationDays} days
        </span>
      </div>
      <div
        aria-label={`${entry.completionPercent}% complete`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={entry.completionPercent}
        className="h-1.5 overflow-hidden rounded-full bg-background"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${entry.completionPercent}%` }}
        />
      </div>
    </div>
  );
}

function EmptyHistory() {
  return (
    <section
      aria-labelledby="history-empty-title"
      className="rounded-2xl bg-surface p-7.5 text-center"
    >
      <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-background text-muted">
        <History aria-hidden className="size-5" />
      </span>
      <h2
        className="text-xl font-bold tracking-tight text-foreground"
        id="history-empty-title"
      >
        No programmes yet
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-loose text-muted">
        Once you start a programme, it will show up here with your progress.
      </p>
      <Button asChild className="mt-5 rounded-full">
        <Link href="/programs/available">Browse programmes</Link>
      </Button>
    </section>
  );
}
