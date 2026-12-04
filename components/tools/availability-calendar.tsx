import { addDaysIso, formatMonth, formatRange, weekday } from "@/lib/format";
import { cn } from "@/lib/cn";

type Range = { startDate: string; endDate: string };

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function monthStarts(today: string, count: number) {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1 + i, 1));
    return date.toISOString().slice(0, 10);
  });
}

function daysIn(monthStart: string) {
  const days: string[] = [];
  for (let d = monthStart; d.slice(0, 7) === monthStart.slice(0, 7); d = addDaysIso(d, 1)) days.push(d);
  return days;
}

/**
 * Read-only view of the next two months: which days are already booked.
 * The grid is visual; screen readers get the same information as a list.
 */
export function AvailabilityCalendar({ booked, today, maxDate }: { booked: Range[]; today: string; maxDate: string }) {
  const isBooked = (d: string) => booked.some((r) => r.startDate <= d && d <= r.endDate);

  return (
    <div>
      <div aria-hidden className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {monthStarts(today, 2).map((start) => (
          <div key={start}>
            <p className="mb-3 text-[0.95rem] font-semibold">{formatMonth(start)}</p>
            <div className="grid grid-cols-7 gap-1 text-center text-[0.72rem] font-semibold text-ink-muted">
              {WEEKDAYS.map((d, i) => (
                <span key={i} className="pb-1">
                  {d}
                </span>
              ))}
              {Array.from({ length: weekday(start) }, (_, i) => (
                <span key={`pad-${i}`} />
              ))}
              {daysIn(start).map((d) => {
                const past = d < today;
                const blocked = isBooked(d);
                const outside = d > maxDate;
                return (
                  <span
                    key={d}
                    className={cn(
                      "grid h-9 place-items-center rounded-md text-[0.85rem] font-medium",
                      past || outside
                        ? "text-ink-muted/40"
                        : blocked
                          ? "bg-navy-900 text-white/90 line-through decoration-white/50"
                          : "bg-brand-50 text-ink",
                      d === today && "ring-2 ring-brand-700 ring-inset",
                    )}
                  >
                    {Number(d.slice(8))}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[0.82rem] text-ink-muted">
        <span className="inline-flex items-center gap-2">
          <span className="size-3.5 rounded-sm bg-brand-50 ring-1 ring-line" /> Free
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3.5 rounded-sm bg-navy-900" /> Booked
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3.5 rounded-sm ring-2 ring-brand-700 ring-inset" /> Today
        </span>
      </div>
      <div className="sr-only">
        {booked.length === 0 ? (
          <p>No bookings yet. Every day in the next 90 days is free.</p>
        ) : (
          <>
            <p>Booked dates:</p>
            <ul>
              {booked.map((r) => (
                <li key={`${r.startDate}-${r.endDate}`}>{formatRange(r.startDate, r.endDate)}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
