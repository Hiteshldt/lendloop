const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-12" -> "12 Dec". Used in server error messages; no Intl dependency. */
export function shortDate(isoDate: string): string {
  const [, month, day] = isoDate.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]}`;
}

export function shortRange(range: { startDate: string; endDate: string }): string {
  return range.startDate === range.endDate
    ? shortDate(range.startDate)
    : `${shortDate(range.startDate)} – ${shortDate(range.endDate)}`;
}
