/**
 * Delivers loan events from the outbox to n8n's "loan notifications" webhook.
 *
 *   mutation (loan change) ──writes──▶ automationEvents row + scheduled `deliver`
 *   deliver (action)       ──signed POST──▶ n8n
 *       2xx   -> delivered
 *       other -> retried with backoff, then marked failed (visible to admins)
 *
 * Network calls happen only in the action, never inside a mutation. A cron
 * sweeps attempts that never reported back (e.g. the action crashed), so an
 * event is never silently stuck.
 */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalMutation, type MutationCtx } from "./_generated/server";
import { appUrl, convexToN8nSecret, loanEventsWebhookUrl } from "./lib/config";
import { firstName } from "./lib/auth";
import { sanitizeErrorMessage } from "./lib/sanitize";
import { signatureHeaders } from "./lib/signing";

/** Delay before retry n (1-based). Six attempts over roughly 2h45m. */
export const RETRY_DELAYS_MS = [30_000, 2 * 60_000, 10 * 60_000, 30 * 60_000, 2 * 60 * 60_000];
export const MAX_ATTEMPTS = RETRY_DELAYS_MS.length + 1;
const ATTEMPT_LEASE_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;
const STALE_PENDING_MS = 2 * 60_000;

/**
 * The only data n8n receives about a loan event: first names and email
 * addresses (needed to address the message), the tool name and dates, and a
 * link back to the app. No ids beyond the loan/event ids, no descriptions,
 * notes or roles.
 */
async function buildPayload(ctx: MutationCtx, event: Doc<"automationEvents">, attempt: number) {
  const loan = await ctx.db.get(event.loanId);
  if (!loan) return null;
  const [tool, lender, borrower] = await Promise.all([
    ctx.db.get(loan.toolId),
    ctx.db.get(loan.lenderId),
    ctx.db.get(loan.borrowerId),
  ]);
  if (!tool || !lender || !borrower) return null;
  return {
    purpose: "loan.event",
    eventId: event._id,
    type: event.type,
    occurredAt: new Date(event._creationTime).toISOString(),
    attempt,
    loan: {
      id: loan._id,
      toolName: tool.name,
      startDate: loan.startDate,
      endDate: loan.endDate,
      closeReason: loan.closeReason ?? null,
      url: `${appUrl()}/loans/${loan._id}`,
    },
    lender: { firstName: firstName(lender), email: lender.email ?? null },
    borrower: { firstName: firstName(borrower), email: borrower.email ?? null },
  };
}

/**
 * Claims the event for one attempt and returns the exact JSON string to sign
 * and send. Returns null if another attempt holds it or it's already settled.
 */
export const beginAttempt = internalMutation({
  args: { eventId: v.id("automationEvents") },
  returns: v.union(v.null(), v.object({ body: v.string() })),
  handler: async (ctx, { eventId }) => {
    const event = await ctx.db.get(eventId);
    if (!event) return null;
    const now = Date.now();
    const leased = event.status === "sending" && (event.leaseExpiresAt ?? 0) > now;
    if (event.status === "delivered" || event.status === "failed" || leased) return null;

    const attempt = event.attempts + 1;
    const payload = await buildPayload(ctx, event, attempt);
    if (!payload) {
      await ctx.db.patch(eventId, { status: "failed", lastError: "Loan, tool or user no longer exists." });
      return null;
    }
    await ctx.db.patch(eventId, {
      status: "sending",
      attempts: attempt,
      lastAttemptAt: now,
      leaseExpiresAt: now + ATTEMPT_LEASE_MS,
    });
    return { body: JSON.stringify(payload) };
  },
});

export const markDelivered = internalMutation({
  args: { eventId: v.id("automationEvents"), httpStatus: v.number() },
  returns: v.null(),
  handler: async (ctx, { eventId, httpStatus }) => {
    const event = await ctx.db.get(eventId);
    if (!event || event.status === "delivered") return null;
    await ctx.db.patch(eventId, {
      status: "delivered",
      deliveredAt: Date.now(),
      lastHttpStatus: httpStatus,
      lastError: undefined,
      leaseExpiresAt: undefined,
      nextAttemptAt: undefined,
    });
    return null;
  },
});

async function failAttempt(
  ctx: MutationCtx,
  event: Doc<"automationEvents">,
  error: string,
  httpStatus?: number,
  retryable = true,
): Promise<void> {
  const now = Date.now();
  const lastError = sanitizeErrorMessage(error);
  if (!retryable || event.attempts >= MAX_ATTEMPTS) {
    await ctx.db.patch(event._id, {
      status: "failed",
      lastError,
      lastHttpStatus: httpStatus,
      leaseExpiresAt: undefined,
      nextAttemptAt: undefined,
    });
    console.warn(`Outbox event ${event._id} failed after ${event.attempts} attempt(s): not retrying`);
    return;
  }
  const delay = RETRY_DELAYS_MS[Math.max(0, event.attempts - 1)];
  await ctx.db.patch(event._id, {
    status: "pending",
    lastError,
    lastHttpStatus: httpStatus,
    leaseExpiresAt: undefined,
    nextAttemptAt: now + delay,
  });
  await ctx.scheduler.runAfter(delay, internal.outbox.deliver, { eventId: event._id });
}

export const recordAttemptFailure = internalMutation({
  args: {
    eventId: v.id("automationEvents"),
    error: v.string(),
    httpStatus: v.optional(v.number()),
    retryable: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, { eventId, error, httpStatus, retryable }) => {
    const event = await ctx.db.get(eventId);
    // Only the attempt that holds the event may fail it.
    if (!event || event.status !== "sending") return null;
    await failAttempt(ctx, event, error, httpStatus, retryable ?? true);
    return null;
  },
});

export const deliver = internalAction({
  args: { eventId: v.id("automationEvents") },
  returns: v.null(),
  handler: async (ctx, { eventId }) => {
    const attempt = await ctx.runMutation(internal.outbox.beginAttempt, { eventId });
    if (!attempt) return null;

    const url = loanEventsWebhookUrl();
    const secret = convexToN8nSecret();
    if (!url || !secret) {
      // Retrying can't fix missing configuration. Fail visibly now; an admin can
      // retry the event once automation is configured.
      await ctx.runMutation(internal.outbox.recordAttemptFailure, {
        eventId,
        error: "Automation isn't configured: set N8N_LOAN_EVENTS_WEBHOOK_URL and CONVEX_TO_N8N_SECRET.",
        retryable: false,
      });
      return null;
    }

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", ...(await signatureHeaders(secret, attempt.body)) },
        body: attempt.body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.ok) {
        await ctx.runMutation(internal.outbox.markDelivered, { eventId, httpStatus: response.status });
      } else {
        await ctx.runMutation(internal.outbox.recordAttemptFailure, {
          eventId,
          httpStatus: response.status,
          error: `n8n responded with HTTP ${response.status}`,
        });
      }
    } catch (err) {
      const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
      await ctx.runMutation(internal.outbox.recordAttemptFailure, {
        eventId,
        error: timedOut
          ? `No response from n8n within ${REQUEST_TIMEOUT_MS / 1000}s`
          : `Could not reach n8n: ${err instanceof Error ? err.message : "network error"}`,
      });
    }
    return null;
  },
});

/** Cron safety net for attempts that never reported back, and retries whose schedule was lost. */
export const sweep = internalMutation({
  args: {},
  returns: v.object({ expired: v.number(), rescheduled: v.number() }),
  handler: async (ctx) => {
    const now = Date.now();
    let expired = 0;
    let rescheduled = 0;
    const sending = await ctx.db
      .query("automationEvents")
      .withIndex("by_status", (q) => q.eq("status", "sending"))
      .take(100);
    for (const event of sending) {
      if ((event.leaseExpiresAt ?? 0) < now) {
        await failAttempt(ctx, event, "The delivery attempt didn't finish (timed out or crashed).");
        expired++;
      }
    }
    const pending = await ctx.db
      .query("automationEvents")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .take(100);
    for (const event of pending) {
      if ((event.nextAttemptAt ?? 0) < now - STALE_PENDING_MS) {
        await ctx.db.patch(event._id, { nextAttemptAt: now });
        await ctx.scheduler.runAfter(0, internal.outbox.deliver, { eventId: event._id });
        rescheduled++;
      }
    }
    return { expired, rescheduled };
  },
});

/** Used by the admin "Retry" button: gives a failed event a fresh set of attempts. */
export async function requeueEvent(ctx: MutationCtx, eventId: Id<"automationEvents">): Promise<boolean> {
  const event = await ctx.db.get(eventId);
  if (!event || event.status !== "failed") return false;
  await ctx.db.patch(eventId, { status: "pending", attempts: 0, nextAttemptAt: Date.now(), leaseExpiresAt: undefined });
  await ctx.scheduler.runAfter(0, internal.outbox.deliver, { eventId });
  return true;
}
