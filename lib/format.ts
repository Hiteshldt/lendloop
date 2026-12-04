/**
 * Display formatting. Loan dates are calendar dates ("YYYY-MM-DD") and are
 * formatted in UTC so "Dec 12" never shifts to "Dec 11" in another timezone.
 * US English, matching LendLoop's audience.
 */
const dayFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const shortFormat = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const timestampFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const asUtc = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

/** "Sat, Dec 12" */
export function formatDay(isoDate: string): string {
  return dayFormat.format(asUtc(isoDate));
}

/** "Dec 12" */
export function formatShortDate(isoDate: string): string {
  return shortFormat.format(asUtc(isoDate));
}

/** "Sat, Dec 12 – Mon, Dec 14", or a single day. */
export function formatRange(startDate: string, endDate: string): string {
  return startDate === endDate ? formatDay(startDate) : `${formatDay(startDate)} – ${formatDay(endDate)}`;
}

export function dayCount(startDate: string, endDate: string): number {
  return Math.round((asUtc(endDate).getTime() - asUtc(startDate).getTime()) / 86_400_000) + 1;
}

export function formatTimestamp(ms: number): string {
  return timestampFormat.format(new Date(ms));
}

/** "2 days ago", "in 3 hours", "now". */
export function formatRelative(ms: number, now: number = Date.now()): string {
  const seconds = Math.round((ms - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 45) return "just now";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return relative.format(Math.round(seconds / 3600), "hour");
  return relative.format(Math.round(seconds / 86_400), "day");
}

/** Today's date where the user is, as "YYYY-MM-DD". */
export function localToday(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function addDaysIso(isoDate: string, days: number): string {
  return new Date(asUtc(isoDate).getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

const monthYearFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });

/** "Dec 2026" for a timestamp, e.g. when a member joined. */
export function formatMonthYear(ms: number): string {
  return monthYearFormat.format(new Date(ms));
}

/** "December 2026" for the first day of a month. */
export function formatMonth(isoDate: string): string {
  return monthFormat.format(asUtc(isoDate));
}

/** 0 = Sunday. */
export function weekday(isoDate: string): number {
  return asUtc(isoDate).getUTCDay();
}
