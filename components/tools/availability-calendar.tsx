"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDaysIso, formatDay, formatMonth, formatRange, weekday } from "@/lib/format";
import { cn } from "@/lib/cn";

type Range = { startDate: string; endDate: string };
/** A range being picked: `end` is empty until the return day is chosen. */
export type Selection = { start: string; end: string };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const ARROW =
  "grid size-8 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-sunken disabled:pointer-events-none disabled:opacity-30";

const monthOf = (isoDate: string) => `${isoDate.slice(0, 7)}-01`;
function shiftMonth(monthStart: string, by: number) {
  const [y, m] = monthStart.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 10);
}
/** The month's days in weeks of seven, padded with nulls so each row starts on Sunday. */
function weeksOf(monthStart: string) {
  const days: (string | null)[] = Array.from({ length: weekday(monthStart) }, () => null);
  for (let d = monthStart; d.slice(0, 7) === monthStart.slice(0, 7); d = addDaysIso(d, 1)) days.push(d);
  while (days.length % 7) days.push(null);
  return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
}

/**
 * One month at a time, with arrows to the next ones. Without `onChange` it
 * only shows which days are booked; with it, members pick a pickup day and a
 * return day, by clicking or with the arrow keys (Enter or Space chooses).
 * While the return day is being picked, days that would run into a booking or
 * past the longest loan are greyed out.
 */
export function AvailabilityCalendar({
  booked,
  today,
  maxDate,
  value,
  onChange,
  maxDays,
}: {
  booked: Range[];
  today: string;
  maxDate: string;
  value?: Selection;
  onChange?: (next: Selection) => void;
  /** Longest loan in days, when picking. */
  maxDays?: number;
}) {
  const picking = Boolean(onChange);
  const [month, setMonth] = useState(() => monthOf(value?.start || today));
  const [focusDay, setFocusDay] = useState(value?.start || today);
  const [hovered, setHovered] = useState<string | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const moved = useRef(false);

  // After an arrow key, move focus to the new day once it's on screen.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    buttons.current.get(focusDay)?.focus();
  }, [focusDay, month]);

  const isBooked = (d: string) => booked.some((r) => r.startDate <= d && d <= r.endDate);
  const start = value?.start ?? "";
  const end = value?.end ?? "";
  const choosingEnd = picking && Boolean(start) && !end;

  // The last day a loan starting on `start` could end: before the next booking, within the longest loan and the booking window.
  const lastEnd = (() => {
    if (!choosingEnd) return maxDate;
    const nextBooking = booked
      .map((r) => r.startDate)
      .filter((d) => d > start)
      .sort()[0];
    const limits = [maxDate, addDaysIso(start, (maxDays ?? 1) - 1)];
    if (nextBooking) limits.push(addDaysIso(nextBooking, -1));
    return limits.sort()[0];
  })();

  const unavailable = (d: string) => d < today || d > maxDate || isBooked(d);
  const blocked = (d: string) => unavailable(d) || (choosingEnd && d > lastEnd);

  const rangeEnd = end || (choosingEnd && hovered && hovered >= start && hovered <= lastEnd ? hovered : "");
  const inRange = (d: string) => Boolean(start && rangeEnd && start <= d && d <= rangeEnd);

  const choose = (d: string) => {
    if (!onChange || blocked(d)) return;
    if (!start || end || d < start) onChange({ start: d, end: "" });
    else onChange({ start, end: d });
  };

  const firstMonth = monthOf(today);
  const lastMonth = monthOf(maxDate);

  const onKeyDown = (event: KeyboardEvent, d: string) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next: string | null = null;
    if (event.key in steps) next = addDaysIso(d, steps[event.key]);
    else if (event.key === "PageUp") next = addDaysIso(d, -28);
    else if (event.key === "PageDown") next = addDaysIso(d, 28);
    if (!next) return;
    event.preventDefault();
    if (next < today) next = today;
    if (next > maxDate) next = maxDate;
    moved.current = true;
    setFocusDay(next);
    setMonth(monthOf(next));
  };

  // The one day in the grid that takes Tab focus.
  const tabDay = focusDay.slice(0, 7) === month.slice(0, 7) ? focusDay : month === firstMonth ? today : month;

  return (
    <div>
      {/* The month and its arrows on one line; the key to the colors sits under the days, where there's room. */}
      <div className="mb-2 flex items-center justify-between gap-3">
        <p id={`month-${month}`} className="text-[0.95rem] font-semibold" aria-live="polite">
          {formatMonth(month)}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            disabled={month <= firstMonth}
            aria-label="Previous month"
            className={ARROW}
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            disabled={month >= lastMonth}
            aria-label="Next month"
            className={ARROW}
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </div>
      </div>

      <div
        role={picking ? "grid" : undefined}
        aria-labelledby={picking ? `month-${month}` : undefined}
        aria-hidden={picking ? undefined : true}
        onMouseLeave={() => setHovered(null)}
        className="text-center"
      >
        <div role={picking ? "row" : undefined} className="grid grid-cols-7 pb-1 text-[0.7rem] font-semibold text-ink-muted">
          {WEEKDAYS.map((name) => (
            <span key={name} role={picking ? "columnheader" : undefined} aria-label={name}>
              {name.slice(0, 2)}
            </span>
          ))}
        </div>
        {weeksOf(month).map((week, i) => (
          <div key={i} role={picking ? "row" : undefined} className="grid grid-cols-7 gap-y-1">
            {week.map((d, j) => {
              if (!d) return <span key={`pad-${j}`} role={picking ? "gridcell" : undefined} />;
              const isUnavailable = unavailable(d);
              const isBlocked = blocked(d);
              const taken = isBooked(d) && d >= today;
              const edge = d === start || d === rangeEnd;
              const between = inRange(d) && !edge;
              const look = cn(
                "grid w-full place-items-center text-sm font-medium transition-colors",
                picking ? "h-10 sm:h-8" : "h-8",
                edge
                  ? "rounded-lg bg-brand-700 text-white"
                  : between
                    ? "bg-brand-100 text-brand-800"
                    : taken
                      ? "rounded-lg bg-sunken text-ink-muted/70 line-through decoration-ink-muted/60"
                      : isBlocked
                        ? "text-ink-muted/35"
                        : picking
                          ? "rounded-lg text-ink hover:bg-brand-50"
                          : "rounded-lg bg-brand-50 text-ink",
                d === today && !edge && "ring-1 ring-brand-700 ring-inset rounded-lg",
              );
              if (!picking) {
                return (
                  <span key={d} className={look}>
                    {Number(d.slice(8))}
                  </span>
                );
              }
              const status = taken ? ", booked" : isUnavailable ? ", unavailable" : isBlocked ? ", too far for this loan" : "";
              return (
                <span key={d} role="gridcell" aria-selected={inRange(d) || d === start}>
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) buttons.current.set(d, el);
                      else buttons.current.delete(d);
                    }}
                    tabIndex={d === tabDay ? 0 : -1}
                    aria-disabled={isBlocked || undefined}
                    aria-label={`${formatDay(d)}${status}${d === start ? ", pickup" : ""}${d === end ? ", return" : ""}`}
                    onClick={() => {
                      setFocusDay(d);
                      choose(d);
                    }}
                    onMouseEnter={() => setHovered(d)}
                    onKeyDown={(event) => onKeyDown(event, d)}
                    className={cn(look, isBlocked ? "cursor-not-allowed" : "cursor-pointer")}
                  >
                    {Number(d.slice(8))}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>

      <div aria-hidden className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.75rem] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded bg-sunken ring-1 ring-line" /> Booked
        </span>
        {picking ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-brand-700" /> Your dates
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-brand-50 ring-1 ring-line" /> Free
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded ring-1 ring-brand-700 ring-inset" /> Today
        </span>
      </div>

      <div className="sr-only">
        {booked.length === 0 ? (
          <p>No bookings yet. Every day up to {formatDay(maxDate)} is free.</p>
        ) : (
          <>
            <p>Already booked:</p>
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
