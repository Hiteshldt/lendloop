/**
 * Plain-language copy for loans: what happens next, and timeline sentences.
 * Kept in one place so the wording is consistent everywhere.
 */
import type { LoanPhase, Perspective } from "@/convex/lib/lifecycle";
import { CLOSE_REASON_LABELS } from "@/convex/lib/domain";
import type { ActivityKind, LoanCloseReason } from "@/convex/lib/validators";
import { formatDay } from "./format";

type LoanContext = {
  phase: LoanPhase;
  perspective: Perspective;
  otherName: string;
  startDate: string;
  endDate: string;
  closeReason: LoanCloseReason | null;
};

export function nextStep({ phase, perspective, otherName, startDate, endDate, closeReason }: LoanContext): string {
  const lender = perspective === "lender";
  switch (phase) {
    case "awaiting_decision":
      return lender
        ? `${otherName} is waiting for your answer. Approving books these dates.`
        : `Waiting for ${otherName} to reply. We'll email you when they do.`;
    case "expired":
      return lender
        ? "The requested dates have passed without an answer. Decline it to close the request."
        : "These dates passed without a reply. You can withdraw the request and try new dates.";
    case "upcoming":
      return lender
        ? `Approved. ${otherName} collects it on ${formatDay(startDate)}.`
        : `Approved! Arrange to collect it from ${otherName} on ${formatDay(startDate)}.`;
    case "active":
      return lender
        ? `${otherName} has it until ${formatDay(endDate)}. Mark it returned when you get it back.`
        : `It's yours until ${formatDay(endDate)}. Please return it to ${otherName} by then.`;
    case "overdue":
      return lender
        ? `It was due back on ${formatDay(endDate)}. ${otherName} gets a reminder each day until you mark it returned.`
        : `This was due back on ${formatDay(endDate)}. Please return it to ${otherName} as soon as you can.`;
    case "returned":
      return lender ? "Returned. Thanks for lending." : "Returned. Thanks for looking after it.";
    case "declined":
    case "cancelled":
      return closeReason ? CLOSE_REASON_LABELS[closeReason] : "This request is closed.";
  }
}

type TimelineEntry = {
  kind: ActivityKind;
  detail: string | null;
  byViewer: boolean;
  actor: "lender" | "borrower" | "system";
};

export function timelineSentence(
  entry: TimelineEntry,
  names: { lender: string; borrower: string },
  perspective: Perspective | null,
): string {
  const who = (role: "lender" | "borrower") => (perspective === role ? "You" : names[role]);
  const actor = entry.byViewer ? "You" : entry.actor === "system" ? "LendLoop" : names[entry.actor];
  const [recipient, channel] = (entry.detail ?? "").split(":");
  const by = channel ? ` by ${channel}` : "";

  switch (entry.kind) {
    case "loan.requested":
      return `${actor} asked to borrow it`;
    case "loan.approved":
      return `${actor} approved the request`;
    case "loan.declined":
      return entry.detail === "dates_taken"
        ? "Closed automatically: another request for these dates was approved"
        : `${actor} declined the request`;
    case "loan.cancelled":
      if (entry.detail === "listing_removed") return "Cancelled because the listing was removed";
      if (entry.detail === "withdrawn_by_borrower") return `${actor} withdrew the request`;
      return `${actor} cancelled the booking`;
    case "loan.returned":
      return `${actor} marked it as returned`;
    case "notification.sent": {
      const person = recipient === "lender" || recipient === "borrower" ? who(recipient) : "The other person";
      return person === "You" ? `You were notified${by}` : `${person} was notified${by}`;
    }
    case "notification.failed":
      return `Notification failed: ${entry.detail ?? "unknown error"}`;
    case "reminder.sent":
      return perspective === "borrower" ? `Overdue reminder sent to you${by}` : `Overdue reminder sent to ${names.borrower}${by}`;
    case "reminder.failed":
      return `Overdue reminder failed: ${entry.detail ?? "unknown error"}`;
    case "automation.retried":
      return "An administrator retried the notification";
    default:
      return "Updated";
  }
}
