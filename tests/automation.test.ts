import { afterEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { MAX_ATTEMPTS } from "../convex/outbox";
import { verifySignature } from "../convex/lib/signing";
import {
  createTool,
  createUser,
  insertLoan,
  NOW,
  SECRETS,
  setup,
  signedFetch,
  teardown,
  TODAY,
  type TestConvex,
} from "./helpers";

afterEach(teardown);

async function overdueLoan(t: TestConvex) {
  const lender = await createUser(t, "lender");
  const borrower = await createUser(t, "borrower");
  const toolId = await createTool(t, lender.id, { name: "Pressure washer" });
  const loanId = await insertLoan(t, {
    toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-08", endDate: "2026-06-12", status: "approved",
  });
  return { lender, borrower, toolId, loanId };
}

const fetchOverdue = (t: TestConvex, runId: string) =>
  signedFetch(t, "/automation/overdue-loans", { purpose: "overdue.fetch", runId, trigger: "manual" });
const claim = (t: TestConvex, key: string, kind = "overdue_reminder", runId?: string) =>
  signedFetch(t, "/automation/deliveries/claim", { purpose: "delivery.claim", key, kind, runId });
const result = (t: TestConvex, key: string, status: "sent" | "failed", runId?: string) =>
  signedFetch(t, "/automation/deliveries/result", {
    purpose: "delivery.result", key, status, channel: "email", recipient: "borrower", runId,
    error: status === "failed" ? "550 mailbox maya@example.com unavailable" : undefined,
  });

describe("signed HTTP endpoints", () => {
  it("reject unsigned, wrongly signed, expired and cross-endpoint requests", async () => {
    const t = setup();
    const payload = { purpose: "overdue.fetch", runId: "run-1", trigger: "manual" };

    const unsigned = await t.fetch("/automation/overdue-loans", { method: "POST", body: JSON.stringify(payload) });
    expect(unsigned.status).toBe(401);
    expect(await unsigned.json()).toEqual({ error: "invalid_signature" });

    expect((await signedFetch(t, "/automation/overdue-loans", payload, { secret: "w".repeat(64) })).status).toBe(401);
    const expired = await signedFetch(t, "/automation/overdue-loans", payload, { nowMs: NOW.getTime() - 10 * 60_000 });
    expect(expired.status).toBe(401);

    // A valid signature for one purpose can't be replayed against another endpoint.
    const wrongPurpose = await signedFetch(t, "/automation/deliveries/claim", payload);
    expect(wrongPurpose.status).toBe(400);
    expect((await signedFetch(t, "/automation/overdue-loans", payload)).status).toBe(200);
  });

  it("fail closed when the secret isn't configured", async () => {
    const t = setup();
    vi.stubEnv("N8N_TO_CONVEX_SECRET", "");
    const response = await signedFetch(t, "/automation/overdue-loans", { purpose: "overdue.fetch", runId: "r", trigger: "manual" });
    expect(response.status).toBe(503);
  });

  it("reject malformed input after a valid signature", async () => {
    const t = setup();
    const response = await signedFetch(t, "/automation/deliveries/claim", { purpose: "delivery.claim", key: "", kind: "pigeon" });
    expect(response.status).toBe(400);
  });
});

describe("overdue reminders", () => {
  it("returns only overdue, unreturned loans with the minimum data needed", async () => {
    const t = setup();
    const { lender, borrower, toolId, loanId } = await overdueLoan(t);
    await insertLoan(t, { toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-01", endDate: "2026-06-03", status: "returned" });
    await insertLoan(t, { toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-14", endDate: "2026-06-16", status: "approved" });

    const body = await (await fetchOverdue(t, "run-1")).json();
    expect(body.date).toBe(TODAY);
    expect(body.loans).toEqual([
      {
        deliveryKey: `reminder:${loanId}:${TODAY}`,
        toolName: "Pressure washer",
        endDate: "2026-06-12",
        daysOverdue: 3,
        borrower: { firstName: "Borrower", email: "borrower@example.com" },
        lenderFirstName: "Lender",
        url: `https://lendloop.test/loans/${loanId}`,
      },
    ]);
  });

  it("sends at most one reminder per loan per day, across repeated and concurrent runs", async () => {
    const t = setup();
    const { loanId } = await overdueLoan(t);
    const key = `reminder:${loanId}:${TODAY}`;

    // Two runs fetch the same loan before either sends.
    expect((await (await fetchOverdue(t, "run-a")).json()).loans).toHaveLength(1);
    expect((await (await fetchOverdue(t, "run-b")).json()).loans).toHaveLength(1);

    expect(await (await claim(t, key, "overdue_reminder", "run-a")).json()).toEqual({ proceed: true, reason: "claimed" });
    expect(await (await claim(t, key, "overdue_reminder", "run-b")).json()).toEqual({ proceed: false, reason: "in_progress" });

    expect(await (await result(t, key, "sent", "run-a")).json()).toEqual({ recorded: true, reason: "sent" });
    expect(await (await result(t, key, "sent", "run-a")).json()).toEqual({ recorded: false, reason: "duplicate" });
    expect(await (await claim(t, key, "overdue_reminder", "run-b")).json()).toEqual({ proceed: false, reason: "already_sent" });

    // A later run the same day finds nothing to do.
    expect((await (await fetchOverdue(t, "run-c")).json()).loans).toEqual([]);

    const deliveries = await t.run((ctx) => ctx.db.query("deliveries").collect());
    expect(deliveries).toHaveLength(1);
    const run = await t.run((ctx) =>
      ctx.db.query("automationRuns").withIndex("by_workflow_and_run", (q) => q.eq("workflow", "overdue_reminders").eq("runId", "run-a")).unique(),
    );
    expect(run).toMatchObject({ eligible: 1, sent: 1 });

    // The next day the loan is eligible again.
    vi.setSystemTime(new Date("2026-06-16T09:00:00Z"));
    expect((await (await fetchOverdue(t, "run-d")).json()).loans).toHaveLength(1);
  });

  it("skips a loan returned between fetching and claiming", async () => {
    const t = setup();
    const { lender, loanId } = await overdueLoan(t);
    await fetchOverdue(t, "run-1");
    await lender.as.mutation(api.loans.markReturned, { loanId });
    expect(await (await claim(t, `reminder:${loanId}:${TODAY}`)).json()).toEqual({ proceed: false, reason: "loan_closed" });
  });

  it("retries failed reminders a bounded number of times and records sanitised errors", async () => {
    const t = setup();
    const { loanId } = await overdueLoan(t);
    const key = `reminder:${loanId}:${TODAY}`;
    for (let attempt = 0; attempt < 3; attempt++) {
      expect((await (await claim(t, key)).json()).proceed).toBe(true);
      await result(t, key, "failed");
    }
    expect(await (await claim(t, key)).json()).toEqual({ proceed: false, reason: "max_attempts" });
    const delivery = await t.run((ctx) => ctx.db.query("deliveries").first());
    expect(delivery?.lastError).toBe("550 mailbox [email] unavailable");
  });

  it("lets a claim be retaken after its lease expires (crash between claim and result)", async () => {
    const t = setup();
    const { loanId } = await overdueLoan(t);
    const key = `reminder:${loanId}:${TODAY}`;
    await claim(t, key);
    vi.setSystemTime(new Date(NOW.getTime() + 6 * 60_000));
    expect(await (await claim(t, key)).json()).toEqual({ proceed: true, reason: "claimed" });
  });

  it("refuses results for keys that were never claimed", async () => {
    const t = setup();
    const response = await result(t, "reminder:abc:2026-06-15", "sent");
    expect(response.status).toBe(409);
  });
});

describe("loan event outbox", () => {
  async function requestLoan(t: TestConvex) {
    const lender = await createUser(t, "lender", { name: "Maya Chen" });
    const borrower = await createUser(t, "borrower", { name: "Tom Becker" });
    const toolId = await createTool(t, lender.id);
    const loanId = await borrower.as.mutation(api.loans.request, {
      toolId, startDate: "2026-06-20", endDate: "2026-06-21", note: "Private note for the lender",
    });
    return { lender, borrower, loanId };
  }

  it("delivers a signed, minimal payload to n8n", async () => {
    const t = setup();
    const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { loanId } = await requestLoan(t);
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://n8n.test/webhook/lendloop/loan-events");
    const headers = init.headers as Record<string, string>;
    const body = init.body as string;
    expect(
      await verifySignature({
        rawBody: body,
        timestamp: headers["x-lendloop-timestamp"],
        signature: headers["x-lendloop-signature"],
        secrets: [SECRETS.convexToN8n],
      }),
    ).toEqual({ ok: true });

    const payload = JSON.parse(body);
    expect(Object.keys(payload).sort()).toEqual(["attempt", "borrower", "eventId", "lender", "loan", "occurredAt", "purpose", "type"]);
    expect(payload.lender).toEqual({ firstName: "Maya", email: "lender@example.com" });
    expect(payload.loan).toMatchObject({ id: loanId, toolName: "Cordless drill" });
    expect(body).not.toContain("Private note");
    expect(body).not.toContain("tokenIdentifier");

    const [event] = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(event).toMatchObject({ status: "delivered", attempts: 1, lastHttpStatus: 200 });
  });

  it("retries with backoff while n8n is down, then gives up visibly", async () => {
    const t = setup();
    const fetchMock = vi.fn(async () => new Response("unavailable", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await requestLoan(t);

    // Run only the first attempt, not the retries it schedules.
    vi.runOnlyPendingTimers();
    await t.finishInProgressScheduledFunctions();
    let [event] = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(event).toMatchObject({ status: "pending", attempts: 1, lastHttpStatus: 503 });
    // First retry is scheduled 30 seconds after the failed attempt.
    expect(event.nextAttemptAt! - NOW.getTime()).toBeGreaterThanOrEqual(30_000);
    expect(event.nextAttemptAt! - NOW.getTime()).toBeLessThan(31_000);

    await t.finishAllScheduledFunctions(vi.runAllTimers);
    [event] = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(fetchMock).toHaveBeenCalledTimes(MAX_ATTEMPTS);
    expect(event).toMatchObject({ status: "failed", attempts: MAX_ATTEMPTS, lastError: "n8n responded with HTTP 503" });
  });

  it("recovers when an admin retries a failed event after n8n is back", async () => {
    const t = setup();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    await requestLoan(t);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    let [event] = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(event.status).toBe("failed");
    expect(event.lastError).toContain("Could not reach n8n");

    const admin = await createUser(t, "admin", { role: "admin" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    await admin.as.mutation(api.admin.retryEvent, { eventId: event._id });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    [event] = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(event.status).toBe("delivered");
  });

  it("deduplicates notification delivery when n8n receives the same event twice", async () => {
    const t = setup();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    await requestLoan(t);
    const [event] = await t.run((ctx) => ctx.db.query("automationEvents").collect());

    expect(await (await claim(t, event._id, "loan_notification")).json()).toMatchObject({ proceed: true });
    await signedFetch(t, "/automation/deliveries/result", {
      purpose: "delivery.result", key: event._id, status: "sent", channel: "email", recipient: "lender",
    });
    expect(await (await claim(t, event._id, "loan_notification")).json()).toEqual({ proceed: false, reason: "already_sent" });
    const timeline = await t.run((ctx) => ctx.db.query("activity").collect());
    expect(timeline.filter((entry) => entry.kind === "notification.sent")).toHaveLength(1);
  });

  it("fails fast and visibly when automation isn't configured, and can be retried later", async () => {
    const t = setup();
    vi.stubEnv("N8N_LOAN_EVENTS_WEBHOOK_URL", "");
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await requestLoan(t);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    let [event] = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(event).toMatchObject({ status: "failed", attempts: 1 });
    expect(event.lastError).toContain("isn't configured");
    expect(fetchMock).not.toHaveBeenCalled();

    vi.stubEnv("N8N_LOAN_EVENTS_WEBHOOK_URL", "https://n8n.test/webhook/lendloop/loan-events");
    const admin = await createUser(t, "admin", { role: "admin" });
    await admin.as.mutation(api.admin.retryEvent, { eventId: event._id });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    [event] = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(event.status).toBe("delivered");
  });

  it("re-queues attempts that never reported back", async () => {
    const t = setup();
    await requestLoan(t);
    const [event] = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    // Simulate an action that crashed after claiming the event.
    await t.run((ctx) => ctx.db.patch(event._id, { status: "sending", attempts: 1, leaseExpiresAt: Date.now() - 1 }));
    expect(await t.mutation(internal.outbox.sweep, {})).toEqual({ expired: 1, rescheduled: 0 });
    const updated = await t.run((ctx) => ctx.db.get(event._id));
    expect(updated?.status).toBe("pending");
  });
});

describe("workflow error reports", () => {
  it("records failed n8n executions without storing sensitive detail", async () => {
    const t = setup();
    const response = await signedFetch(t, "/automation/workflow-errors", {
      purpose: "workflow.error",
      workflowId: "LendLoopNotify01",
      workflowName: "LendLoop · Loan notifications",
      executionId: "42",
      failedNode: "Send email",
      message: "Invalid login for user tom@example.com with token abcdefghijklmnopqrstuvwxyz0123456789",
    });
    expect(response.status).toBe(200);
    const run = await t.run((ctx) => ctx.db.query("automationRuns").first());
    expect(run).toMatchObject({ workflow: "loan_notifications", status: "failed", failedNode: "Send email" });
    expect(run?.errorMessage).toBe("Invalid login for user [email] with token [redacted]");
  });
});
