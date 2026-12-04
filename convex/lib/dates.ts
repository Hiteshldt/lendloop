/**
 * Loans use calendar dates ("YYYY-MM-DD"), not timestamps. A borrower asks for
 * "the 12th to the 14th", which has no time of day or timezone. Storing plain
 * dates makes overlap checks simple string comparisons and avoids DST bugs.
 *
 * The server's notion of "today" is the UTC date. Request validation allows one
 * day of slack so a user in any timezone can still request "today".
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export type DateRange = { startDate: string; endDate: string };

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function todayUtc(now: number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  return new Date(parsed.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((b - a) / DAY_MS);
}

/**
 * The days an approved loan keeps the tool. Until the lender marks it
 * returned, an overdue loan still has the tool, so its hold runs through today.
 */
export function heldRange(loan: DateRange, today: string): DateRange {
  return { startDate: loan.startDate, endDate: loan.endDate < today ? today : loan.endDate };
}

/** Inclusive overlap: a loan ending on the 12th conflicts with one starting on the 12th. */
export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}
