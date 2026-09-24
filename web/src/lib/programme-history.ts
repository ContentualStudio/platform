import { resolveTimezone } from "./challenge-progress";
import type { ProgrammeHistoryEntry } from "../schemas/programme-history.schema";

/** Shown in place of a programme that is no longer in the catalogue. */
export const RETIRED_PROGRAMME_TITLE = "Programme no longer available";

export function historyTitle(entry: ProgrammeHistoryEntry): string {
  return entry.title ?? RETIRED_PROGRAMME_TITLE;
}

export function historyStatusLabel(entry: ProgrammeHistoryEntry): string {
  switch (entry.status) {
    case "active":
      return "In progress";
    case "completed":
      return "Completed";
    case "abandoned":
      return "Ended early";
  }
}

/**
 * "3 Sep 2026" in the user's own timezone, so a journey started late in the
 * evening does not show as the next day. An unknown or missing timezone falls
 * back to UTC.
 */
export function formatHistoryDate(iso: string, timezone: string | null): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: resolveTimezone(timezone),
  }).format(new Date(iso));
}
