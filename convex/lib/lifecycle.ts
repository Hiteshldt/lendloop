/**
 * The loan state machine, as pure functions. Mutations use these to authorise
 * transitions, and queries use the same functions to tell the UI which actions
 * to offer, so the buttons a user sees always match what the server accepts.
 */
import { fail } from "./errors";
import { LOAN_STATUS_LABELS } from "./domain";
import type { LoanStatus } from "./validators";

export const LOAN_TRANSITIONS: Record<LoanStatus, readonly LoanStatus[]> = {
  pending: ["approved", "declined", "cancelled"],
  approved: ["returned", "cancelled"],
  declined: [],
  cancelled: [],
  returned: [],
};

export function canTransition(from: LoanStatus, to: LoanStatus): boolean {
  return LOAN_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: LoanStatus, to: LoanStatus): void {
  if (canTransition(from, to)) return;
  if (from === to) {
    fail("INVALID_TRANSITION", `This request is already marked as ${LOAN_STATUS_LABELS[from].toLowerCase()}.`);
  }
  fail(
    "INVALID_TRANSITION",
    `This request is ${LOAN_STATUS_LABELS[from].toLowerCase()}, so it can't be changed to ${LOAN_STATUS_LABELS[to].toLowerCase()}.`,
  );
}

/**
 * Where a loan is in its life, from the participants' point of view.
 * `expired`: still pending but every requested day has passed.
 * `overdue`: approved, not returned, and the end date has passed.
 */
export type LoanPhase =
  | "awaiting_decision"
  | "expired"
  | "upcoming"
  | "active"
  | "overdue"
  | "declined"
  | "cancelled"
  | "returned";

type LoanDates = { status: LoanStatus; startDate: string; endDate: string };

export function loanPhase(loan: LoanDates, today: string): LoanPhase {
  switch (loan.status) {
    case "pending":
      return loan.endDate < today ? "expired" : "awaiting_decision";
    case "approved":
      if (today < loan.startDate) return "upcoming";
      if (today > loan.endDate) return "overdue";
      return "active";
    default:
      return loan.status;
  }
}

export type LoanAction = "approve" | "decline" | "withdraw" | "cancel" | "mark_returned";
export type Perspective = "lender" | "borrower";

export function availableActions(loan: LoanDates, perspective: Perspective, today: string): LoanAction[] {
  const phase = loanPhase(loan, today);
  if (perspective === "lender") {
    switch (phase) {
      case "awaiting_decision":
        return ["approve", "decline"];
      case "expired":
        return ["decline"];
      case "upcoming":
        return ["cancel"];
      case "active":
      case "overdue":
        return ["mark_returned"];
      default:
        return [];
    }
  }
  switch (phase) {
    case "awaiting_decision":
    case "expired":
      return ["withdraw"];
    case "upcoming":
      return ["cancel"];
    default:
      return [];
  }
}
