/**
 * Idempotency for messages n8n sends. Each notification or reminder has a
 * stable key:
 *
 *   loan notification  -> the outbox event id
 *   overdue reminder   -> "reminder:<loanId>:<YYYY-MM-DD>"  (at most one per loan per day)
 *
 * n8n claims the key before sending and records the result afterwards. A
 * second claim for a key that was sent, or is being sent, is refused, so
 * webhook retries, duplicate runs and replays don't send a second message.
 *
 * Exactly-once delivery isn't guaranteed: if n8n sends an email and then
 * crashes before recording the result, the claim lease expires and a retry
 * can send it again. That window is a few seconds wide and is documented in
 * the README rather than hidden.
 */
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { logActivity } from "./lib/activity";
import { todayUtc } from "./lib/dates";
import { sanitizeErrorMessage } from "./lib/sanitize";
import { deliveryKind, type DeliveryKind } from "./lib/validators";

export const CLAIM_LEASE_MS = 5 * 60_000;
export const MAX_REMINDER_ATTEMPTS_PER_DAY = 3;

const REMINDER_KEY = /^reminder:([a-z0-9]+):(\d{4}-\d{2}-\d{2})$/;

export function reminderKey(loanId: Id<"loans">, date: string): string {
  return `reminder:${loanId}:${date}`;
}

type Target = { ok: true; loanId: Id<"loans"> } | { ok: false; reason: string };

async function resolveTarget(ctx: MutationCtx, key: string, kind: DeliveryKind, now: number): Promise<Target> {
  if (kind === "loan_notification") {
    const eventId = ctx.db.normalizeId("automationEvents", key);
    const event = eventId ? await ctx.db.get(eventId) : null;
    return event ? { ok: true, loanId: event.loanId } : { ok: false, reason: "unknown_event" };
  }
  const match = REMINDER_KEY.exec(key);
  const loanId = match ? ctx.db.normalizeId("loans", match[1]) : null;
  const loan = loanId ? await ctx.db.get(loanId) : null;
  if (!match || !loan) return { ok: false, reason: "unknown_loan" };
  if (match[2] !== todayUtc(now)) return { ok: false, reason: "stale_date" };
  // Re-checked at claim time: the loan may have been returned since the run fetched it.
  if (loan.status !== "approved") return { ok: false, reason: "loan_closed" };
  if (loan.endDate >= match[2]) return { ok: false, reason: "not_overdue" };
  return { ok: true, loanId: loan._id };
}

async function bumpRun(
  ctx: MutationCtx,
  kind: DeliveryKind,
  runId: string | undefined,
  field: "sent" | "failed" | "skipped",
): Promise<void> {
  if (!runId || kind !== "overdue_reminder") return;
  const run = await ctx.db
    .query("automationRuns")
    .withIndex("by_workflow_and_run", (q) => q.eq("workflow", "overdue_reminders").eq("runId", runId))
    .unique();
  if (run) await ctx.db.patch(run._id, { [field]: run[field] + 1 });
}

export const claim = internalMutation({
  args: { key: v.string(), kind: deliveryKind, runId: v.optional(v.string()) },
  returns: v.object({ proceed: v.boolean(), reason: v.string() }),
  handler: async (ctx, { key, kind, runId }) => {
    const now = Date.now();
    const skip = async (reason: string) => {
      await bumpRun(ctx, kind, runId, "skipped");
      return { proceed: false, reason };
    };

    const target = await resolveTarget(ctx, key, kind, now);
    if (!target.ok) return await skip(target.reason);

    const existing = await ctx.db
      .query("deliveries")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (!existing) {
      await ctx.db.insert("deliveries", {
        key,
        kind,
        loanId: target.loanId,
        status: "claimed",
        attempts: 1,
        claimExpiresAt: now + CLAIM_LEASE_MS,
        runId,
        updatedAt: now,
      });
      return { proceed: true, reason: "claimed" };
    }
    if (existing.kind !== kind) return await skip("kind_mismatch");
    if (existing.status === "sent") return await skip("already_sent");
    if (existing.status === "claimed" && (existing.claimExpiresAt ?? 0) > now) return await skip("in_progress");
    if (kind === "overdue_reminder" && existing.attempts >= MAX_REMINDER_ATTEMPTS_PER_DAY) {
      return await skip("max_attempts");
    }
    await ctx.db.patch(existing._id, {
      status: "claimed",
      attempts: existing.attempts + 1,
      claimExpiresAt: now + CLAIM_LEASE_MS,
      runId,
      updatedAt: now,
    });
    return { proceed: true, reason: "claimed" };
  },
});

export const recordResult = internalMutation({
  args: {
    key: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    channel: v.string(),
    recipient: v.optional(v.union(v.literal("lender"), v.literal("borrower"))),
    error: v.optional(v.string()),
    runId: v.optional(v.string()),
  },
  returns: v.object({ recorded: v.boolean(), reason: v.string() }),
  handler: async (ctx, args) => {
    const delivery = await ctx.db
      .query("deliveries")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    if (!delivery) return { recorded: false, reason: "not_claimed" };
    // Results are final once sent; a repeated failure report for the same attempt is a no-op.
    if (delivery.status === "sent" || (delivery.status === "failed" && args.status === "failed")) {
      return { recorded: false, reason: "duplicate" };
    }

    const now = Date.now();
    const channel = args.channel.replace(/[^a-z0-9_-]/gi, "").slice(0, 20) || "unknown";
    const isReminder = delivery.kind === "overdue_reminder";
    const runId = args.runId ?? delivery.runId;

    if (args.status === "sent") {
      await ctx.db.patch(delivery._id, {
        status: "sent",
        sentAt: now,
        channel,
        claimExpiresAt: undefined,
        lastError: undefined,
        updatedAt: now,
      });
      if (isReminder) await ctx.db.patch(delivery.loanId, { lastReminderAt: now });
      await logActivity(ctx, {
        kind: isReminder ? "reminder.sent" : "notification.sent",
        audience: "participants",
        loanId: delivery.loanId,
        detail: isReminder ? `borrower:${channel}` : `${args.recipient ?? "participant"}:${channel}`,
      });
      await bumpRun(ctx, delivery.kind, runId, "sent");
      return { recorded: true, reason: "sent" };
    }

    const lastError = sanitizeErrorMessage(args.error ?? "Unknown error");
    await ctx.db.patch(delivery._id, {
      status: "failed",
      channel,
      lastError,
      claimExpiresAt: undefined,
      updatedAt: now,
    });
    await logActivity(ctx, {
      kind: isReminder ? "reminder.failed" : "notification.failed",
      audience: "admin",
      loanId: delivery.loanId,
      detail: lastError,
    });
    await bumpRun(ctx, delivery.kind, runId, "failed");
    return { recorded: true, reason: "failed" };
  },
});
