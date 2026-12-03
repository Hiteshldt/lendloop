/**
 * Server side of the "overdue reminders" n8n workflow, plus a sink for errors
 * reported by the n8n error workflow.
 */
import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { firstName } from "./lib/auth";
import { appUrl } from "./lib/config";
import { daysBetween, todayUtc } from "./lib/dates";
import { sanitizeErrorMessage } from "./lib/sanitize";
import { MAX_REMINDER_ATTEMPTS_PER_DAY, reminderKey } from "./deliveries";
import type { AutomationWorkflow } from "./lib/validators";

/** Reminders handled per run. Anything beyond this is picked up by the next run. */
export const REMINDER_BATCH_SIZE = 100;

/** n8n workflow ids are fixed in the exported JSON, so errors can be attributed reliably. */
const WORKFLOW_IDS: Record<string, AutomationWorkflow> = {
  LendLoopNotify01: "loan_notifications",
  LendLoopRemind01: "overdue_reminders",
};

/**
 * Starts (or resumes) a reminder run and returns the loans that still need
 * today's reminder. Safe to call again with the same runId: an HTTP retry
 * gets the same answer without creating a second run.
 *
 * A loan is eligible when it's approved, its end date is before today, and
 * today's reminder hasn't been sent, isn't being sent, and hasn't failed too
 * often. Returned loans are never "approved", so they're excluded by the index.
 */
export const startReminderRun = internalMutation({
  args: { runId: v.string(), trigger: v.string() },
  handler: async (ctx, { runId, trigger }) => {
    const now = Date.now();
    const today = todayUtc(now);

    let run = await ctx.db
      .query("automationRuns")
      .withIndex("by_workflow_and_run", (q) => q.eq("workflow", "overdue_reminders").eq("runId", runId))
      .unique();
    if (!run) {
      const id = await ctx.db.insert("automationRuns", {
        workflow: "overdue_reminders",
        runId,
        trigger,
        status: "running",
        forDate: today,
        eligible: 0,
        sent: 0,
        failed: 0,
        skipped: 0,
      });
      run = (await ctx.db.get(id))!;
    }

    const overdue = await ctx.db
      .query("loans")
      .withIndex("by_status_and_end_date", (q) => q.eq("status", "approved").lt("endDate", today))
      .take(REMINDER_BATCH_SIZE);

    const loans = [];
    for (const loan of overdue) {
      const key = reminderKey(loan._id, today);
      const delivery = await ctx.db
        .query("deliveries")
        .withIndex("by_key", (q) => q.eq("key", key))
        .unique();
      if (delivery) {
        const inFlight = delivery.status === "claimed" && (delivery.claimExpiresAt ?? 0) > now;
        if (delivery.status === "sent" || inFlight || delivery.attempts >= MAX_REMINDER_ATTEMPTS_PER_DAY) continue;
      }
      const [tool, borrower, lender] = await Promise.all([
        ctx.db.get(loan.toolId),
        ctx.db.get(loan.borrowerId),
        ctx.db.get(loan.lenderId),
      ]);
      if (!tool || !borrower || !lender) continue;
      loans.push({
        deliveryKey: key,
        toolName: tool.name,
        endDate: loan.endDate,
        daysOverdue: daysBetween(loan.endDate, today),
        borrower: { firstName: firstName(borrower), email: borrower.email ?? null },
        lenderFirstName: firstName(lender),
        url: `${appUrl()}/loans/${loan._id}`,
      });
    }

    await ctx.db.patch(run._id, { eligible: loans.length });
    return { runId, date: today, loans };
  },
});

export const finishRun = internalMutation({
  args: { runId: v.string() },
  handler: async (ctx, { runId }) => {
    const run = await ctx.db
      .query("automationRuns")
      .withIndex("by_workflow_and_run", (q) => q.eq("workflow", "overdue_reminders").eq("runId", runId))
      .unique();
    if (!run) return null;
    if (run.status === "running") {
      await ctx.db.patch(run._id, {
        status: run.failed > 0 ? "completed_with_errors" : "completed",
        finishedAt: Date.now(),
      });
    }
    return { eligible: run.eligible, sent: run.sent, failed: run.failed, skipped: run.skipped };
  },
});

export const recordWorkflowError = internalMutation({
  args: {
    workflowId: v.optional(v.string()),
    workflowName: v.string(),
    executionId: v.string(),
    failedNode: v.optional(v.string()),
    message: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const workflow: AutomationWorkflow = (args.workflowId && WORKFLOW_IDS[args.workflowId]) || "unknown";
    const fields = {
      status: "failed" as const,
      failedNode: args.failedNode ? args.failedNode.slice(0, 80) : undefined,
      errorMessage: sanitizeErrorMessage(args.message),
      finishedAt: Date.now(),
    };
    const existing = await ctx.db
      .query("automationRuns")
      .withIndex("by_workflow_and_run", (q) => q.eq("workflow", workflow).eq("runId", args.executionId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, fields);
    } else {
      await ctx.db.insert("automationRuns", {
        workflow,
        runId: args.executionId,
        trigger: "error workflow",
        eligible: 0,
        sent: 0,
        failed: 0,
        skipped: 0,
        ...fields,
      });
    }
    console.warn(`n8n reported a failed execution (${workflow}, node: ${fields.failedNode ?? "unknown"})`);
    return null;
  },
});
