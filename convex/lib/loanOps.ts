/**
 * Write-side helpers shared by loan, listing and admin mutations. Every loan
 * state change goes through here so it always records a timeline entry and
 * queues an automation event in the same transaction.
 */
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { logActivity } from "./activity";
import { assertTransition } from "./lifecycle";
import type { LoanCloseReason, LoanEventType } from "./validators";

/**
 * Inserts an outbox row and schedules delivery. Both are part of the calling
 * mutation's transaction: if the mutation rolls back, no event is sent, and if
 * it commits, the event is durably recorded even if n8n is unreachable.
 */
export async function enqueueLoanEvent(
  ctx: MutationCtx,
  type: LoanEventType,
  loanId: Id<"loans">,
): Promise<Id<"automationEvents">> {
  const eventId = await ctx.db.insert("automationEvents", {
    type,
    loanId,
    status: "pending",
    attempts: 0,
    nextAttemptAt: Date.now(),
  });
  await ctx.scheduler.runAfter(0, internal.outbox.deliver, { eventId });
  return eventId;
}

export async function closeLoan(
  ctx: MutationCtx,
  loan: Doc<"loans">,
  change: { status: "declined" | "cancelled"; reason: LoanCloseReason; actorId?: Id<"users"> },
): Promise<void> {
  assertTransition(loan.status, change.status);
  const now = Date.now();
  await ctx.db.patch(loan._id, {
    status: change.status,
    closeReason: change.reason,
    closedAt: now,
    decidedAt: loan.status === "pending" ? now : loan.decidedAt,
    updatedAt: now,
  });
  const kind = change.status === "declined" ? "loan.declined" : "loan.cancelled";
  await logActivity(ctx, {
    kind,
    audience: "participants",
    loanId: loan._id,
    actorId: change.actorId,
    detail: change.reason,
  });
  await enqueueLoanEvent(ctx, kind, loan._id);
}
