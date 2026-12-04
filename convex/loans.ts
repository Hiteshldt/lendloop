import { v } from "convex/values";
import { photoUrl } from "./photos";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { userMutation, userQuery } from "./lib/functions";
import { isAdmin, publicName } from "./lib/auth";
import { fail } from "./lib/errors";
import { LIMITS } from "./lib/domain";
import { addDays, daysBetween, heldRange, isIsoDate, rangesOverlap, todayUtc, type DateRange } from "./lib/dates";
import { assertTransition, availableActions, loanPhase, type Perspective } from "./lib/lifecycle";
import { logActivity } from "./lib/activity";
import { closeLoan, enqueueLoanEvent } from "./lib/loanOps";
import { cleanMultiline } from "./lib/sanitize";
import { shortDate, shortRange } from "./lib/format";

const LIST_LIMIT = 100;

export function validateRequestedDates(range: DateRange, today: string): void {
  if (!isIsoDate(range.startDate) || !isIsoDate(range.endDate)) {
    fail("INVALID_INPUT", "Please choose a valid pickup date and return date.");
  }
  if (range.endDate < range.startDate) {
    fail("INVALID_INPUT", "The return date must be on or after the pickup date.");
  }
  // One day of slack: "today" in UTC may already be tomorrow for the borrower, or still yesterday.
  if (range.startDate < addDays(today, -1)) {
    fail("INVALID_INPUT", "The pickup date can't be in the past.");
  }
  if (daysBetween(range.startDate, range.endDate) + 1 > LIMITS.maxLoanDays) {
    fail("INVALID_INPUT", `Loans can last up to ${LIMITS.maxLoanDays} days.`);
  }
  if (range.startDate > addDays(today, LIMITS.maxAdvanceDays)) {
    fail("INVALID_INPUT", `You can request up to ${LIMITS.maxAdvanceDays} days ahead.`);
  }
}

async function approvedLoansForTool(ctx: QueryCtx, toolId: Id<"tools">) {
  return await ctx.db
    .query("loans")
    .withIndex("by_tool_and_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .collect();
}

/**
 * Loads a loan the viewer takes part in. Anyone else gets the same "not found"
 * as for a missing id, so loan ids can't be probed.
 */
async function loadAsParticipant(
  ctx: QueryCtx,
  loanId: Id<"loans">,
  viewerId: Id<"users">,
): Promise<{ loan: Doc<"loans">; perspective: Perspective }> {
  const loan = await ctx.db.get(loanId);
  if (loan?.lenderId === viewerId) return { loan, perspective: "lender" };
  if (loan?.borrowerId === viewerId) return { loan, perspective: "borrower" };
  fail("NOT_FOUND", "We couldn't find that request.");
}

function requireLender(perspective: Perspective, action: string): void {
  if (perspective !== "lender") fail("FORBIDDEN", `Only the lender can ${action}.`);
}

export const request = userMutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
    note: v.optional(v.string()),
  },
  returns: v.id("loans"),
  handler: async (ctx, args) => {
    const { viewer } = ctx;
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.status !== "listed") fail("NOT_FOUND", "This tool is no longer available to borrow.");
    if (tool.ownerId === viewer._id) fail("FORBIDDEN", "You can't borrow your own tool.");

    const today = todayUtc();
    const range = { startDate: args.startDate, endDate: args.endDate };
    validateRequestedDates(range, today);

    const note = args.note ? cleanMultiline(args.note) : "";
    if (note.length > LIMITS.requestNote.max) {
      fail("INVALID_INPUT", `Please keep your note under ${LIMITS.requestNote.max} characters.`);
    }

    const clash = (await approvedLoansForTool(ctx, tool._id)).find((loan) => rangesOverlap(heldRange(loan, today), range));
    if (clash && clash.endDate < today) {
      fail("CONFLICT", "This tool hasn't come back from its last loan yet. Please choose dates from tomorrow on.");
    }
    if (clash) {
      fail("CONFLICT", `This tool is already booked for ${shortRange(clash)}. Please choose different dates.`);
    }

    const myPending = await ctx.db
      .query("loans")
      .withIndex("by_borrower_and_status", (q) => q.eq("borrowerId", viewer._id).eq("status", "pending"))
      .collect();
    if (myPending.some((loan) => loan.toolId === tool._id && rangesOverlap(loan, range))) {
      fail("CONFLICT", "You already have a request for this tool on overlapping dates.");
    }
    if (myPending.length >= LIMITS.maxOpenRequestsPerBorrower) {
      fail(
        "LIMIT_REACHED",
        `You have ${myPending.length} requests waiting for a reply. Please wait for some answers or withdraw one first.`,
      );
    }

    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      lenderId: tool.ownerId,
      borrowerId: viewer._id,
      startDate: range.startDate,
      endDate: range.endDate,
      note: note || undefined,
      status: "pending",
      updatedAt: Date.now(),
    });
    await logActivity(ctx, { kind: "loan.requested", audience: "participants", loanId, actorId: viewer._id });
    await enqueueLoanEvent(ctx, "loan.requested", loanId);
    return loanId;
  },
});

/**
 * Approves a pending request and declines any other pending requests for
 * overlapping dates.
 *
 * Double-booking is prevented by the overlap check below. Convex runs each
 * mutation as a serializable transaction: if two approvals for overlapping
 * dates race, both read the same set of approved loans, the second commit
 * conflicts, Convex re-runs it, and on the re-run it sees the first approval
 * and fails with CONFLICT.
 */
export const approve = userMutation({
  args: { loanId: v.id("loans"), pickupNote: v.optional(v.string()) },
  returns: v.object({ autoDeclined: v.number() }),
  handler: async (ctx, { loanId, pickupNote }) => {
    const { loan, perspective } = await loadAsParticipant(ctx, loanId, ctx.viewer._id);
    requireLender(perspective, "approve this request");
    assertTransition(loan.status, "approved");

    const today = todayUtc();
    if (loan.endDate < today) {
      fail("INVALID_TRANSITION", "The requested dates have already passed. Decline this request instead.");
    }
    const tool = await ctx.db.get(loan.toolId);
    if (!tool || tool.status === "removed") {
      fail("CONFLICT", "This listing has been removed, so the request can't be approved.");
    }
    if (tool.status === "in_review") {
      fail("CONFLICT", "This listing is waiting for an admin's review. You can approve requests once it's back in Browse.");
    }
    const approved = await approvedLoansForTool(ctx, loan.toolId);
    // A loan past its return date that isn't marked returned means the tool may
    // not be back, so the lender settles that first. This also keeps the record
    // honest when the tool did come back and nobody marked it.
    const notBack = approved.find((other) => other.endDate < today);
    if (notBack) {
      fail(
        "CONFLICT",
        `This tool is still out on a loan that was due back ${shortDate(notBack.endDate)}. Mark that loan returned first, then approve this one.`,
      );
    }
    const clash = approved.find((other) => rangesOverlap(other, loan));
    if (clash) {
      fail("CONFLICT", `You've already approved a loan for ${shortRange(clash)}, which overlaps these dates.`);
    }

    const note = pickupNote ? cleanMultiline(pickupNote) : "";
    if (note.length > LIMITS.pickupNote.max) {
      fail("INVALID_INPUT", `Keep pickup instructions to ${LIMITS.pickupNote.max} characters or fewer.`);
    }
    const now = Date.now();
    await ctx.db.patch(loan._id, { status: "approved", pickupNote: note || undefined, decidedAt: now, updatedAt: now });
    await logActivity(ctx, {
      kind: "loan.approved",
      audience: "participants",
      loanId: loan._id,
      actorId: ctx.viewer._id,
    });
    await enqueueLoanEvent(ctx, "loan.approved", loan._id);

    const competing = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", loan.toolId).eq("status", "pending"))
      .collect();
    let autoDeclined = 0;
    for (const other of competing) {
      if (other._id !== loan._id && rangesOverlap(other, loan)) {
        await closeLoan(ctx, other, { status: "declined", reason: "dates_taken" });
        autoDeclined++;
      }
    }
    return { autoDeclined };
  },
});

export const decline = userMutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const { loan, perspective } = await loadAsParticipant(ctx, loanId, ctx.viewer._id);
    requireLender(perspective, "decline this request");
    await closeLoan(ctx, loan, { status: "declined", reason: "declined_by_lender", actorId: ctx.viewer._id });
    return null;
  },
});

/**
 * Borrower withdraws a pending request, or either side cancels an approved
 * loan before pickup. Once a loan has started it can only end by being
 * returned.
 */
export const cancel = userMutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const { loan, perspective } = await loadAsParticipant(ctx, loanId, ctx.viewer._id);
    if (loan.status === "pending") {
      if (perspective !== "borrower") fail("FORBIDDEN", "To turn down a request, decline it instead.");
      await closeLoan(ctx, loan, { status: "cancelled", reason: "withdrawn_by_borrower", actorId: ctx.viewer._id });
      return null;
    }
    assertTransition(loan.status, "cancelled");
    if (loan.startDate <= todayUtc()) {
      fail("INVALID_TRANSITION", "This loan has already started, so it can't be cancelled. It ends when it's returned.");
    }
    await closeLoan(ctx, loan, {
      status: "cancelled",
      reason: perspective === "lender" ? "cancelled_by_lender" : "cancelled_by_borrower",
      actorId: ctx.viewer._id,
    });
    return null;
  },
});

export const markReturned = userMutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const { loan, perspective } = await loadAsParticipant(ctx, loanId, ctx.viewer._id);
    requireLender(perspective, "mark this loan as returned");
    assertTransition(loan.status, "returned");
    if (loan.startDate > todayUtc()) {
      fail("INVALID_TRANSITION", "This loan hasn't started yet. Cancel it instead if the handover isn't happening.");
    }
    const now = Date.now();
    await ctx.db.patch(loan._id, { status: "returned", returnedAt: now, closedAt: now, updatedAt: now });
    await logActivity(ctx, {
      kind: "loan.returned",
      audience: "participants",
      loanId: loan._id,
      actorId: ctx.viewer._id,
    });
    await enqueueLoanEvent(ctx, "loan.returned", loan._id);
    return null;
  },
});

/** Shared shape for list rows. Only the other party's short public name is exposed. */
async function summarize(ctx: QueryCtx, loan: Doc<"loans">, perspective: Perspective, today: string) {
  const [tool, other] = await Promise.all([
    ctx.db.get(loan.toolId),
    ctx.db.get(perspective === "lender" ? loan.borrowerId : loan.lenderId),
  ]);
  return {
    _id: loan._id,
    _creationTime: loan._creationTime,
    tool: tool
      ? {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          isRemoved: tool.status === "removed",
          photoUrl: await photoUrl(ctx, tool.photoId),
        }
      : null,
    otherPartyName: other ? publicName(other) : "A neighbor",
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    phase: loanPhase(loan, today),
    closeReason: loan.closeReason ?? null,
    actions: availableActions(loan, perspective, today),
    lastReminderAt: loan.lastReminderAt ?? null,
  };
}

export const myRequests = userQuery({
  args: {},
  handler: async (ctx) => {
    const today = todayUtc();
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", ctx.viewer._id))
      .order("desc")
      .take(LIST_LIMIT);
    return await Promise.all(loans.map((loan) => summarize(ctx, loan, "borrower", today)));
  },
});

export const incoming = userQuery({
  args: {},
  handler: async (ctx) => {
    const today = todayUtc();
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderId", ctx.viewer._id))
      .order("desc")
      .take(LIST_LIMIT);
    const pending = loans.filter((loan) => loan.status === "pending");
    return await Promise.all(
      loans.map(async (loan) => ({
        ...(await summarize(ctx, loan, "lender", today)),
        note: loan.note ?? null,
        // Shown in the approve dialog: approving this one declines these.
        overlappingRequests:
          loan.status === "pending"
            ? pending.filter((o) => o._id !== loan._id && o.toolId === loan.toolId && rangesOverlap(o, loan)).length
            : 0,
      })),
    );
  },
});

/** Badge counts for the navigation. */
export const navCounts = userQuery({
  args: {},
  handler: async (ctx) => {
    const today = todayUtc();
    const [incomingPending, borrowing] = await Promise.all([
      ctx.db
        .query("loans")
        .withIndex("by_lender_and_status", (q) => q.eq("lenderId", ctx.viewer._id).eq("status", "pending"))
        .collect(),
      ctx.db
        .query("loans")
        .withIndex("by_borrower_and_status", (q) => q.eq("borrowerId", ctx.viewer._id).eq("status", "approved"))
        .collect(),
    ]);
    return {
      incomingPending: incomingPending.filter((loan) => loan.endDate >= today).length,
      overdueBorrowed: borrowing.filter((loan) => loan.endDate < today).length,
    };
  },
});

/** Loan detail with its activity timeline. Participants and admins only. */
export const get = userQuery({
  args: { loanId: v.string() },
  handler: async (ctx, args) => {
    const loanId = ctx.db.normalizeId("loans", args.loanId);
    const loan = loanId ? await ctx.db.get(loanId) : null;
    if (!loan) return null;
    const perspective: Perspective | null =
      loan.lenderId === ctx.viewer._id ? "lender" : loan.borrowerId === ctx.viewer._id ? "borrower" : null;
    const viewerIsAdmin = isAdmin(ctx.viewer);
    if (!perspective && !viewerIsAdmin) return null;

    const today = todayUtc();
    const [tool, lender, borrower, entries] = await Promise.all([
      ctx.db.get(loan.toolId),
      ctx.db.get(loan.lenderId),
      ctx.db.get(loan.borrowerId),
      ctx.db
        .query("activity")
        .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
        .order("asc")
        .take(100),
    ]);

    const actorRole = (actorId: Id<"users"> | undefined): "lender" | "borrower" | "system" =>
      actorId === loan.lenderId ? "lender" : actorId === loan.borrowerId ? "borrower" : "system";
    const timeline = entries
      .filter((entry) => entry.audience === "participants" || viewerIsAdmin)
      .map((entry) => ({
        _id: entry._id,
        at: entry._creationTime,
        kind: entry.kind,
        detail: entry.detail ?? null,
        byViewer: entry.actorId === ctx.viewer._id,
        actor: actorRole(entry.actorId),
      }));

    return {
      _id: loan._id,
      _creationTime: loan._creationTime,
      perspective,
      tool: tool
        ? {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          isRemoved: tool.status === "removed",
          photoUrl: await photoUrl(ctx, tool.photoId),
          area: tool.location?.area ?? null,
        }
        : null,
      lenderName: lender ? publicName(lender) : "A neighbor",
      lenderIsTrusted: lender?.isTrustedLender ?? false,
      borrowerName: borrower ? publicName(borrower) : "A neighbor",
      startDate: loan.startDate,
      endDate: loan.endDate,
      // The note is a message to the lender; the borrower wrote it, so both may read it.
      note: loan.note ?? null,
      pickupNote: perspective && loan.status === "approved" ? loan.pickupNote ?? null : null,
      status: loan.status,
      phase: loanPhase(loan, today),
      closeReason: loan.closeReason ?? null,
      actions: perspective ? availableActions(loan, perspective, today) : [],
      timeline,
    };
  },
});
