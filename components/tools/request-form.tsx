"use client";

import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CircleAlert, Send } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { LIMITS } from "@/convex/lib/domain";
import { addDaysIso, dayCount, formatRange, localToday } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/states";

type Range = { startDate: string; endDate: string };

/** Same rules as the server, checked as the person types. The server still has the final say. */
function validate(start: string, end: string, booked: Range[]): { start?: string; end?: string } {
  const today = localToday();
  if (!start) return { start: "Choose a pickup date." };
  if (start < today) return { start: "The pickup date can't be in the past." };
  if (start > addDaysIso(today, LIMITS.maxAdvanceDays)) {
    return { start: `You can book up to ${LIMITS.maxAdvanceDays} days ahead.` };
  }
  if (!end) return { end: "Choose a return date." };
  if (end < start) return { end: "The return date must be on or after the pickup date." };
  if (dayCount(start, end) > LIMITS.maxLoanDays) return { end: `Loans can last up to ${LIMITS.maxLoanDays} days.` };
  const clash = booked.find((b) => start <= b.endDate && b.startDate <= end);
  if (clash) return { end: `Those dates overlap a booking (${formatRange(clash.startDate, clash.endDate)}).` };
  return {};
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
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const errors = touched ? validate(start, end, booked) : {};
  const ready = start && end && Object.keys(validate(start, end, booked)).length === 0;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    setServerError(null);
    if (Object.keys(validate(start, end, booked)).length > 0) return;
    setSubmitting(true);
    try {
      const loanId = await request({ toolId, startDate: start, endDate: end, note: note.trim() || undefined });
      toast.success(`Request sent to ${ownerName}`, { description: "We'll email you when they reply." });
      router.push(`/loans/${loanId}`);
    } catch (error) {
      setServerError(errorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-label={`Request to borrow the ${toolName}`}>
      {serverError && (
        <Notice tone="danger" icon={CircleAlert}>
          <span role="alert">{serverError}</span>
        </Notice>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <TextField
          label="Pickup date"
          type="date"
          required
          value={start}
          min={today}
          max={addDaysIso(today, LIMITS.maxAdvanceDays)}
          onChange={(e) => {
            setStart(e.target.value);
            if (!end || e.target.value > end) setEnd(e.target.value);
          }}
          error={errors.start}
        />
        <TextField
          label="Return date"
          type="date"
          required
          value={end}
          min={start || today}
          max={start ? addDaysIso(start, LIMITS.maxLoanDays - 1) : undefined}
          onChange={(e) => setEnd(e.target.value)}
          error={errors.end}
        />
      </div>
      <TextArea
        label={`Message for ${ownerName}`}
        optional
        rows={3}
        maxLength={LIMITS.requestNote.max}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="What's it for? When could you collect it?"
        hint={`${note.length}/${LIMITS.requestNote.max} characters. Only ${ownerName} can read this.`}
      />
      {ready && (
        <p className="text-sm text-ink-muted" aria-live="polite">
          {dayCount(start, end)} {dayCount(start, end) === 1 ? "day" : "days"}: {formatRange(start, end)}
        </p>
      )}
      <Button type="submit" pending={submitting} className="w-full">
        <Send aria-hidden className="size-4" />
        Send request
      </Button>
      <p className="text-[0.85rem] text-ink-muted">
        {ownerName} will be emailed. Nothing is booked until they approve.
      </p>
    </form>
  );
}
