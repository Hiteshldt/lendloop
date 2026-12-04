"use client";

import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CircleAlert, Send } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { LIMITS } from "@/convex/lib/domain";
import { addDaysIso, dayCount, formatDay, formatRange, localToday } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";
import { Notice } from "@/components/ui/states";
import { AvailabilityCalendar, type Selection } from "./availability-calendar";

type Range = { startDate: string; endDate: string };

/** Same rules as the server. The calendar already prevents most of these; the server still has the final say. */
function validate({ start, end }: Selection, booked: Range[]): string | null {
  const today = localToday();
  if (!start) return "Pick the day you'd collect it on the calendar.";
  if (start < today) return "The pickup date can't be in the past.";
  if (start > addDaysIso(today, LIMITS.maxAdvanceDays)) return `You can book up to ${LIMITS.maxAdvanceDays} days ahead.`;
  if (!end) return "Now pick the day you'd bring it back. For one day, click the pickup day again.";
  if (end < start) return "The return date must be on or after the pickup date.";
  if (dayCount(start, end) > LIMITS.maxLoanDays) return `Loans can last up to ${LIMITS.maxLoanDays} days.`;
  const clash = booked.find((b) => start <= b.endDate && b.startDate <= end);
  if (clash) return `Those dates overlap a booking (${formatRange(clash.startDate, clash.endDate)}).`;
  return null;
}

/** "Pickup" or "Return" with the chosen day, or a prompt. */
function DateBox({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className={cn("rounded-lg border px-3 py-1.5", active ? "border-brand-700 ring-1 ring-brand-700" : "border-line-strong/60")}>
      <p className="text-xs font-semibold text-ink-muted">{label}</p>
      <p className={cn("text-sm font-semibold", !value && "font-normal text-ink-muted")}>{value ? formatDay(value) : "Choose a day"}</p>
    </div>
  );
}

export function RequestForm({
  toolId,
  toolName,
  ownerName,
  booked,
}: {
  toolId: Id<"tools">;
  toolName: string;
  ownerName: string;
  booked: Range[];
}) {
  const router = useRouter();
  const request = useMutation(api.loans.request);
  const today = localToday();
  const [dates, setDates] = useState<Selection>({ start: "", end: "" });
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const problem = validate(dates, booked);
  const shownProblem = touched ? problem : null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    setServerError(null);
    if (problem) return;
    setSubmitting(true);
    try {
      const loanId = await request({ toolId, startDate: dates.start, endDate: dates.end, note: note.trim() || undefined });
      toast.success(`Request sent to ${ownerName}`, { description: "We'll email you when they reply." });
      router.push(`/loans/${loanId}`);
    } catch (error) {
      setServerError(errorMessage(error));
      setSubmitting(false);
    }
  };

  const days = dates.start && dates.end ? dayCount(dates.start, dates.end) : 0;

  return (
    <form onSubmit={submit} noValidate className="space-y-3.5" aria-label={`Request to borrow the ${toolName}`}>
      {serverError && (
        <Notice tone="danger" icon={CircleAlert}>
          <span role="alert">{serverError}</span>
        </Notice>
      )}

      <fieldset>
        <legend className="sr-only">Dates</legend>
        <div className="mb-2.5 grid grid-cols-2 gap-2">
          <DateBox label="Pickup" value={dates.start} active={!dates.start} />
          <DateBox label="Return" value={dates.end} active={Boolean(dates.start) && !dates.end} />
        </div>
        <AvailabilityCalendar
          booked={booked}
          today={today}
          maxDate={addDaysIso(today, LIMITS.maxAdvanceDays)}
          maxDays={LIMITS.maxLoanDays}
          value={dates}
          onChange={(next) => {
            setDates(next);
            setServerError(null);
          }}
        />
        <div className="mt-2 flex min-h-6 items-center justify-between gap-3 text-sm" aria-live="polite">
          {shownProblem ? (
            <p role="alert" className="font-semibold text-red-ink">
              {shownProblem}
            </p>
          ) : days > 0 ? (
            <p className="font-semibold">
              {days} {days === 1 ? "day" : "days"} · {formatRange(dates.start, dates.end)}
            </p>
          ) : (
            <p className="text-ink-muted">
              {dates.start
                ? "Now pick the return day."
                : `Up to ${LIMITS.maxLoanDays} days, starting within ${LIMITS.maxAdvanceDays} days.`}
            </p>
          )}
          {dates.start && (
            <button
              type="button"
              onClick={() => setDates({ start: "", end: "" })}
              className="shrink-0 font-semibold text-brand-700 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      </fieldset>

      <TextArea
        label={`Message for ${ownerName}`}
        optional
        rows={2}
        maxLength={LIMITS.requestNote.max}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="What's it for? When could you pick it up?"
        hint={`Only ${ownerName} sees this · ${note.length}/${LIMITS.requestNote.max}`}
      />
      <Button type="submit" pending={submitting} className="w-full">
        <Send aria-hidden className="size-4" />
        Send request
      </Button>
      <p className="text-center text-sm text-ink-muted">Nothing is booked until {ownerName} approves.</p>
    </form>
  );
}
