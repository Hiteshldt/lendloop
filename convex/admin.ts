/**
 * Moderation and operations. Every function here is built on adminQuery /
 * adminMutation, which check the caller's stored role on the server. The
 * admin capabilities are exactly the ones the product needs: remove any
 * listing, see all loans, mark trusted lenders, review listings when manual
 * review is on, and look after automation.
 */
import { v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, internalMutation, internalQuery } from "./_generated/server";
import { adminMutation, adminQuery } from "./lib/functions";
import { requireAdmin, requireViewer } from "./lib/auth";
import { fail } from "./lib/errors";
import { LIMITS } from "./lib/domain";
import { todayUtc } from "./lib/dates";
import { loanPhase } from "./lib/lifecycle";
import { logActivity } from "./lib/activity";
import { cleanText } from "./lib/sanitize";
import { convexToN8nSecret, loanEventsWebhookUrl, n8nToConvexSecrets, remindersWebhookUrl } from "./lib/config";
import { signatureHeaders } from "./lib/signing";
import { closeOpenLoansForRemovedTool } from "./tools";
import { requeueEvent } from "./outbox";
import { listingReviewMode as listingReviewModeValidator, loanStatus } from "./lib/validators";
import { listingReviewMode } from "./lib/settings";
import { photoUrl } from "./photos";

const loanFilter = v.union(loanStatus, v.literal("awaiting_decision"), v.literal("active"), v.literal("overdue"));
export type AdminLoanFilter = typeof loanFilter.type;

export const listLoans = adminQuery({
  args: { status: v.optional(loanFilter), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { status, paginationOpts }) => {
    const today = todayUtc();
    const loans = ctx.db.query("loans");
    const query =
      status === "awaiting_decision"
        ? loans.withIndex("by_status_and_end_date", (q) => q.eq("status", "pending").gte("endDate", today))
        : status === "active"
          ? loans.withIndex("by_status_and_end_date", (q) => q.eq("status", "approved").gte("endDate", today))
              .filter((q) => q.lte(q.field("startDate"), today))
          : status === "overdue"
            ? loans.withIndex("by_status_and_end_date", (q) => q.eq("status", "approved").lt("endDate", today))
            : status
              ? loans.withIndex("by_status", (q) => q.eq("status", status))
              : loans;
    const page = await query.order("desc").paginate(paginationOpts);
    return {
      ...page,
      page: await Promise.all(
        page.page.map(async (loan) => {
          const [tool, lender, borrower] = await Promise.all([
            ctx.db.get(loan.toolId),
            ctx.db.get(loan.lenderId),
            ctx.db.get(loan.borrowerId),
          ]);
          return {
            _id: loan._id,
            _creationTime: loan._creationTime,
            toolName: tool?.name ?? "Unknown tool",
            lenderName: lender?.name ?? "Unknown",
            borrowerName: borrower?.name ?? "Unknown",
            startDate: loan.startDate,
            endDate: loan.endDate,
            status: loan.status,
            phase: loanPhase(loan, today),
          };
        }),
      ),
    };
  },
});

export const listListings = adminQuery({
  args: { status: v.union(v.literal("listed"), v.literal("in_review"), v.literal("removed")) },
  handler: async (ctx, { status }) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_status", (q) => q.eq("status", status))
      .order("desc")
      .take(200);
    return await Promise.all(
      tools.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId);
        return {
          _id: tool._id,
          _creationTime: tool._creationTime,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          photoUrl: await photoUrl(ctx, tool.photoId),
          area: tool.location?.area ?? null,
          updatedAt: tool.updatedAt,
          ownerName: owner?.name ?? "Unknown",
          ownerIsTrusted: owner?.isTrustedLender ?? false,
          handPicked: tool.handPickedAt !== undefined,
          removedBy: tool.removedBy ?? null,
          removalReason: tool.removalReason ?? null,
        };
      }),
    );
  },
});

/**
 * Removes any listing. Unlike an owner, an admin can remove a tool that is
 * currently lent out: pending requests and not-yet-started loans are
 * cancelled, but a loan already in progress stays open so its return is
 * still recorded.
 */
export const removeListing = adminMutation({
  args: { toolId: v.id("tools"), reason: v.string() },
  returns: v.null(),
  handler: async (ctx, { toolId, reason }) => {
    const tool = await ctx.db.get(toolId);
    if (!tool) fail("NOT_FOUND", "We couldn't find that listing.");
    if (tool.status === "removed") fail("INVALID_TRANSITION", "This listing has already been removed.");
    const cleaned = cleanText(reason);
    if (cleaned.length < 3 || cleaned.length > LIMITS.removalReason.max) {
      fail("INVALID_INPUT", `Please give a short reason (3–${LIMITS.removalReason.max} characters). The owner will see it.`);
    }
    await closeOpenLoansForRemovedTool(ctx, toolId, todayUtc());
    const now = Date.now();
    await ctx.db.patch(toolId, {
      status: "removed",
      removedAt: now,
      removedBy: "admin",
      removalReason: cleaned,
      updatedAt: now,
    });
    await logActivity(ctx, {
      kind: "listing.removed",
      audience: "admin",
      toolId,
      subjectUserId: tool.ownerId,
      actorId: ctx.viewer._id,
      detail: cleaned,
    });
    return null;
  },
});

/** The review setting, and how many listings are waiting. */
export const listingReview = adminQuery({
  args: {},
  handler: async (ctx) => {
    const waiting = await ctx.db
      .query("tools")
      .withIndex("by_status", (q) => q.eq("status", "in_review"))
      .take(100);
    return { mode: await listingReviewMode(ctx), waiting: waiting.length };
  },
});

/**
 * Switches between publishing listings straight away ("auto") and holding
 * new and edited ones for an admin ("manual"). Turning manual review off
 * doesn't publish what's waiting: each of those is still approved or removed.
 */
export const setListingReview = adminMutation({
  args: { mode: listingReviewModeValidator },
  returns: v.null(),
  handler: async (ctx, { mode }) => {
    const current = await ctx.db.query("appSettings").first();
    if ((current?.listingReview ?? "auto") === mode) return null;
    const now = Date.now();
    if (current) await ctx.db.patch(current._id, { listingReview: mode, updatedAt: now, updatedBy: ctx.viewer._id });
    else await ctx.db.insert("appSettings", { listingReview: mode, updatedAt: now, updatedBy: ctx.viewer._id });
    await logActivity(ctx, {
      kind: "settings.listing_review",
      audience: "admin",
      actorId: ctx.viewer._id,
      detail: mode === "manual" ? "Manual review: new and edited listings wait for approval" : "Auto-approve: listings go live straight away",
    });
    return null;
  },
});

/** Publishes a listing that was waiting for review. To reject one, use removeListing with a reason. */
export const approveListing = adminMutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    const tool = await ctx.db.get(toolId);
    if (!tool) fail("NOT_FOUND", "We couldn't find that listing.");
    if (tool.status !== "in_review") fail("INVALID_TRANSITION", "This listing isn't waiting for review.");
    await ctx.db.patch(toolId, { status: "listed", updatedAt: Date.now() });
    await logActivity(ctx, {
      kind: "listing.approved",
      audience: "admin",
      toolId,
      subjectUserId: tool.ownerId,
      actorId: ctx.viewer._id,
    });
    return null;
  },
});

/**
 * Adds a live listing to the home page's "Hand-picked" row, or takes it off.
 * The row stays short (LIMITS.maxHandPicked), and every change is in the
 * audit log.
 */
export const setHandPicked = adminMutation({
  args: { toolId: v.id("tools"), picked: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { toolId, picked }) => {
    const tool = await ctx.db.get(toolId);
    if (!tool) fail("NOT_FOUND", "We couldn't find that listing.");
    if ((tool.handPickedAt !== undefined) === picked) return null;
    if (picked) {
      if (tool.status !== "listed") fail("INVALID_TRANSITION", "Only live listings can be hand-picked.");
      const current = await ctx.db
        .query("tools")
        .withIndex("by_hand_picked", (q) => q.gt("handPickedAt", 0))
        .take(LIMITS.maxHandPicked * 2);
      if (current.filter((t) => t.status === "listed").length >= LIMITS.maxHandPicked) {
        fail("LIMIT_REACHED", `The row holds ${LIMITS.maxHandPicked} tools. Take one off first.`);
      }
    }
    await ctx.db.patch(toolId, { handPickedAt: picked ? Date.now() : undefined });
    await logActivity(ctx, {
      kind: picked ? "listing.hand_picked" : "listing.hand_pick_removed",
      audience: "admin",
      toolId,
      subjectUserId: tool.ownerId,
      actorId: ctx.viewer._id,
    });
    return null;
  },
});

/** Members who have listed at least one tool: the people trust applies to. */
export const listLenders = adminQuery({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").order("desc").take(500);
    const rows = await Promise.all(
      users.map(async (user) => {
        const listed = await ctx.db
          .query("tools")
          .withIndex("by_owner_and_status", (q) => q.eq("ownerId", user._id).eq("status", "listed"))
          .take(LIMITS.maxActiveListingsPerOwner);
        const loans = await ctx.db
          .query("loans")
          .withIndex("by_lender_and_status", (q) => q.eq("lenderId", user._id).eq("status", "returned"))
          .take(100);
        return {
          _id: user._id,
          name: user.name,
          role: user.role,
          isTrustedLender: user.isTrustedLender,
          isSelf: user._id === ctx.viewer._id,
          activeListings: listed.length,
          completedLoans: loans.length,
        };
      }),
    );
    return rows.filter((row) => row.activeListings > 0 || row.isTrustedLender);
  },
});

export const setTrustedLender = adminMutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { userId, trusted }) => {
    // Separation of duties: nobody, including an admin, vouches for themselves.
    if (userId === ctx.viewer._id) fail("FORBIDDEN", "You can't change your own Trusted Lender status.");
    const user = await ctx.db.get(userId);
    if (!user) fail("NOT_FOUND", "We couldn't find that member.");
    if (user.isTrustedLender === trusted) return null;
    await ctx.db.patch(userId, { isTrustedLender: trusted, trustedAt: trusted ? Date.now() : undefined });
    await logActivity(ctx, {
      kind: trusted ? "user.trusted" : "user.untrusted",
      audience: "admin",
      subjectUserId: userId,
      actorId: ctx.viewer._id,
    });
    return null;
  },
});

/**
 * The numbers across the top of the admin page. Each count stops at 1000,
 * which is plenty for one neighborhood; the UI shows "1000+" past that.
 */
export const overview = adminQuery({
  args: {},
  handler: async (ctx) => {
    const today = todayUtc();
    const cap = 1000;
    const [listed, inReview, pending, approved, failedDeliveries, failedEvents] = await Promise.all([
      ctx.db.query("tools").withIndex("by_status", (q) => q.eq("status", "listed")).take(cap),
      ctx.db.query("tools").withIndex("by_status", (q) => q.eq("status", "in_review")).take(cap),
      ctx.db.query("loans").withIndex("by_status", (q) => q.eq("status", "pending")).take(cap),
      ctx.db.query("loans").withIndex("by_status", (q) => q.eq("status", "approved")).take(cap),
      ctx.db.query("deliveries").withIndex("by_status", (q) => q.eq("status", "failed")).take(cap),
      ctx.db.query("automationEvents").withIndex("by_status", (q) => q.eq("status", "failed")).take(cap),
    ]);
    return {
      cap,
      review: await listingReviewMode(ctx),
      waitingReview: inReview.length,
      activeListings: listed.length,
      awaitingReply: pending.filter((loan) => loan.endDate >= today).length,
      onLoan: approved.filter((loan) => loan.startDate <= today && loan.endDate >= today).length,
      overdue: approved.filter((loan) => loan.endDate < today).length,
      automationConnected: Boolean(loanEventsWebhookUrl()) && Boolean(convexToN8nSecret()) && n8nToConvexSecrets().length > 0,
      automationProblems: failedDeliveries.length + failedEvents.length,
    };
  },
});

/** Operational view of the automation pipeline. Never returns secrets or URLs, only whether they're set. */
export const automationOverview = adminQuery({
  args: {},
  handler: async (ctx) => {
    const [events, failedDeliveries, runs] = await Promise.all([
      ctx.db.query("automationEvents").order("desc").take(40),
      ctx.db
        .query("deliveries")
        .withIndex("by_status", (q) => q.eq("status", "failed"))
        .order("desc")
        .take(20),
      ctx.db.query("automationRuns").order("desc").take(20),
    ]);
    const loanLabel = async (loanId: Id<"loans">) => {
      const loan = await ctx.db.get(loanId);
      const tool = loan ? await ctx.db.get(loan.toolId) : null;
      return tool?.name ?? "Unknown tool";
    };
    return {
      config: {
        loanEventsWebhook: Boolean(loanEventsWebhookUrl()),
        remindersWebhook: Boolean(remindersWebhookUrl()),
        outgoingSecret: Boolean(convexToN8nSecret()),
        incomingSecret: n8nToConvexSecrets().length > 0,
      },
      events: await Promise.all(
        events.map(async (event) => ({
          _id: event._id,
          _creationTime: event._creationTime,
          type: event.type,
          toolName: await loanLabel(event.loanId),
          loanId: event.loanId,
          status: event.status,
          attempts: event.attempts,
          nextAttemptAt: event.nextAttemptAt ?? null,
          lastHttpStatus: event.lastHttpStatus ?? null,
          lastError: event.lastError ?? null,
          deliveredAt: event.deliveredAt ?? null,
        })),
      ),
      failedDeliveries: await Promise.all(
        failedDeliveries.map(async (delivery) => ({
          _id: delivery._id,
          kind: delivery.kind,
          toolName: await loanLabel(delivery.loanId),
          loanId: delivery.loanId,
          attempts: delivery.attempts,
          lastError: delivery.lastError ?? null,
          updatedAt: delivery.updatedAt,
        })),
      ),
      runs: runs.map((run) => ({
        _id: run._id,
        _creationTime: run._creationTime,
        workflow: run.workflow,
        runId: run.runId,
        trigger: run.trigger ?? null,
        status: run.status,
        forDate: run.forDate ?? null,
        eligible: run.eligible,
        sent: run.sent,
        failed: run.failed,
        skipped: run.skipped,
        failedNode: run.failedNode ?? null,
        errorMessage: run.errorMessage ?? null,
        finishedAt: run.finishedAt ?? null,
      })),
    };
  },
});

export const retryEvent = adminMutation({
  args: { eventId: v.id("automationEvents") },
  returns: v.null(),
  handler: async (ctx, { eventId }) => {
    const requeued = await requeueEvent(ctx, eventId);
    if (!requeued) fail("INVALID_TRANSITION", "Only events that have failed can be retried.");
    const event = (await ctx.db.get(eventId))!;
    await logActivity(ctx, {
      kind: "automation.retried",
      audience: "admin",
      loanId: event.loanId,
      actorId: ctx.viewer._id,
      detail: event.type,
    });
    return null;
  },
});

export const auditLog = adminQuery({
  args: {},
  handler: async (ctx) => {
    const entries = await ctx.db
      .query("activity")
      .withIndex("by_audience", (q) => q.eq("audience", "admin"))
      .order("desc")
      .take(50);
    return await Promise.all(
      entries.map(async (entry) => {
        const [actor, subject, tool] = await Promise.all([
          entry.actorId ? ctx.db.get(entry.actorId) : null,
          entry.subjectUserId ? ctx.db.get(entry.subjectUserId) : null,
          entry.toolId ? ctx.db.get(entry.toolId) : null,
        ]);
        return {
          _id: entry._id,
          at: entry._creationTime,
          kind: entry.kind,
          actorName: actor?.name ?? null,
          subjectName: subject?.name ?? null,
          toolName: tool?.name ?? null,
          loanId: entry.loanId ?? null,
          detail: entry.detail ?? null,
        };
      }),
    );
  },
});

export const assertAdmin = internalQuery({
  args: {},
  returns: v.id("users"),
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    requireAdmin(viewer);
    return viewer._id;
  },
});

export const logReminderTrigger = internalMutation({
  args: { actorId: v.id("users"), outcome: v.string() },
  returns: v.null(),
  handler: async (ctx, { actorId, outcome }) => {
    await logActivity(ctx, {
      kind: "automation.reminders_triggered",
      audience: "admin",
      actorId,
      detail: outcome,
    });
    return null;
  },
});

/**
 * "Run reminders now" for reviewers. Sends a signed request to the n8n
 * reminders workflow's webhook trigger, which runs the same steps as the
 * daily schedule.
 */
export const triggerReminderRun = action({
  args: {},
  returns: v.object({ ok: v.boolean(), message: v.string() }),
  handler: async (ctx) => {
    const actorId: Id<"users"> = await ctx.runQuery(internal.admin.assertAdmin, {});
    const url = remindersWebhookUrl();
    const secret = convexToN8nSecret();
    if (!url || !secret) {
      return { ok: false, message: "Set N8N_REMINDERS_WEBHOOK_URL and CONVEX_TO_N8N_SECRET in Convex first." };
    }
    const body = JSON.stringify({ purpose: "reminders.trigger", requestedAt: new Date().toISOString() });
    let outcome: string;
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", ...(await signatureHeaders(secret, body)) },
        body,
        signal: AbortSignal.timeout(10_000),
      });
      outcome = response.ok ? "accepted" : `rejected (HTTP ${response.status})`;
    } catch {
      outcome = "unreachable";
    }
    await ctx.runMutation(internal.admin.logReminderTrigger, { actorId, outcome });
    return outcome === "accepted"
      ? { ok: true, message: "Reminder run started in n8n. Results appear below in a few seconds." }
      : { ok: false, message: `n8n ${outcome === "unreachable" ? "couldn't be reached" : outcome}.` };
  },
});
