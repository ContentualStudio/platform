// Timezone-aware wall-clock helpers shared across every write path that needs
// "what day is it for this user" rather than "what day is it on the server".

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number;
}

export function zonedParts(instant: Date, timezone: string): DateParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = formatter.formatToParts(instant);
  const lookup = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  return {
    year: lookup("year"),
    month: lookup("month"),
    day: lookup("day"),
  };
}

// How far ahead of UTC `timezone` is at `instant`, in milliseconds.
export function timezoneOffsetMs(instant: Date, timezone: string): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(instant);
  const lookup = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  const asUtc = Date.UTC(
    lookup("year"),
    lookup("month") - 1,
    lookup("day"),
    lookup("hour") % 24,
    lookup("minute"),
    lookup("second"),
  );

  return asUtc - instant.getTime();
}

// YYYY-MM-DD wall-clock date in `timezone`, suitable for direct binding to a
// Postgres `date` parameter. Downstream day arithmetic (+1 day, < day - 1)
// must be done as Postgres date operators on the bound value, never as JS
// `Date` math on this string.
export function localDateFor(instant: Date, timezone: string): string {
  const { year, month, day } = zonedParts(instant, timezone);
  const pad = (value: number, width: number) =>
    String(value).padStart(width, "0");

  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}
