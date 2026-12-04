import { afterEach, describe, expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { createTool, createUser, expectAppError, insertLoan, setup, teardown } from "./helpers";

afterEach(teardown);

async function scenario() {
  const t = setup();
  const lender = await createUser(t, "lender");
  const borrower = await createUser(t, "borrower");
  const neighbor = await createUser(t, "neighbor");
  const toolId = await createTool(t, lender.id);
  return { t, lender, borrower, neighbor, toolId };
}

describe("borrow requests", () => {
  it("rejects invalid date ranges", async () => {
    const { borrower, toolId } = await scenario();
    const request = (startDate: string, endDate: string) =>
      borrower.as.mutation(api.loans.request, { toolId, startDate, endDate });
    await expectAppError(request("2026-06-20", "2026-06-18"), "INVALID_INPUT"); // ends before it starts
    await expectAppError(request("2026-06-10", "2026-06-12"), "INVALID_INPUT"); // in the past
    await expectAppError(request("2026-06-20", "2026-07-10"), "INVALID_INPUT"); // longer than 14 days
    await expectAppError(request("2026-12-01", "2026-12-02"), "INVALID_INPUT"); // more than 90 days ahead
    await expectAppError(request("2026-02-30", "2026-03-01"), "INVALID_INPUT"); // not a real date
    await expectAppError(request("20/06/2026", "21/06/2026"), "INVALID_INPUT"); // wrong format
  });

  it("accepts today's date and tolerates one day of timezone difference", async () => {
    const { borrower, toolId } = await scenario();
    await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-15", endDate: "2026-06-15" });
    await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-14", endDate: "2026-06-14" });
  });

  it("doesn't let an owner borrow their own tool", async () => {
    const { lender, toolId } = await scenario();
    await expectAppError(
      lender.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-21" }),
      "FORBIDDEN",
    );
  });

  it("refuses dates that overlap an approved loan, and duplicate requests", async () => {
    const { t, lender, borrower, neighbor, toolId } = await scenario();
    await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: neighbor.id, startDate: "2026-06-20", endDate: "2026-06-22", status: "approved",
    });
    await expectAppError(
      borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-22", endDate: "2026-06-23" }),
      "CONFLICT",
    );
    await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-23", endDate: "2026-06-24" });
    await expectAppError(
      borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-24", endDate: "2026-06-25" }),
      "CONFLICT",
    );
  });

  it("refuses requests for removed listings", async () => {
    const { lender, borrower, toolId } = await scenario();
    await lender.as.mutation(api.tools.remove, { toolId });
    await expectAppError(
      borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-21" }),
      "NOT_FOUND",
    );
  });
});

describe("lender decisions", () => {
  it("only lets the lender approve or decline", async () => {
    const { lender, borrower, neighbor, toolId } = await scenario();
    const loanId = await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-21" });
    await expectAppError(borrower.as.mutation(api.loans.approve, { loanId }), "FORBIDDEN");
    await expectAppError(borrower.as.mutation(api.loans.decline, { loanId }), "FORBIDDEN");
    await expectAppError(neighbor.as.mutation(api.loans.approve, { loanId }), "NOT_FOUND");
    await lender.as.mutation(api.loans.approve, { loanId });
  });

  it("approving declines overlapping pending requests automatically", async () => {
    const { lender, borrower, neighbor, toolId } = await scenario();
    const first = await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-22" });
    const overlapping = await neighbor.as.mutation(api.loans.request, { toolId, startDate: "2026-06-22", endDate: "2026-06-24" });
    const separate = await neighbor.as.mutation(api.loans.request, { toolId, startDate: "2026-06-26", endDate: "2026-06-27" });

    const incoming = await lender.as.query(api.loans.incoming, {});
    expect(incoming.find((loan) => loan._id === first)?.overlappingRequests).toBe(1);

    expect(await lender.as.mutation(api.loans.approve, { loanId: first })).toEqual({ autoDeclined: 1 });
    const view = await neighbor.as.query(api.loans.myRequests, {});
    expect(view.find((loan) => loan._id === overlapping)).toMatchObject({ status: "declined", closeReason: "dates_taken" });
    expect(view.find((loan) => loan._id === separate)?.status).toBe("pending");
  });

  it("prevents double-booking even when two approvals race", async () => {
    const { t, lender, borrower, neighbor, toolId } = await scenario();
    // Two overlapping pending requests that both exist before either is approved.
    const a = await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-20", endDate: "2026-06-22", status: "pending",
    });
    const b = await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: neighbor.id, startDate: "2026-06-21", endDate: "2026-06-23", status: "pending",
    });
    const results = await Promise.allSettled([
      lender.as.mutation(api.loans.approve, { loanId: a }),
      lender.as.mutation(api.loans.approve, { loanId: b }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const approved = await t.run((ctx) =>
      ctx.db
        .query("loans")
        .withIndex("by_tool_and_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
        .collect(),
    );
    expect(approved).toHaveLength(1);
  });

  it("refuses to approve an overlapping request directly", async () => {
    const { t, lender, borrower, neighbor, toolId } = await scenario();
    await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: neighbor.id, startDate: "2026-06-20", endDate: "2026-06-22", status: "approved",
    });
    const clash = await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-22", endDate: "2026-06-23", status: "pending",
    });
    await expectAppError(lender.as.mutation(api.loans.approve, { loanId: clash }), "CONFLICT");
  });
});

describe("loan lifecycle", () => {
  it("rejects invalid and repeated transitions", async () => {
    const { t, lender, borrower, toolId } = await scenario();
    const loanId = await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-21" });
    await expectAppError(lender.as.mutation(api.loans.markReturned, { loanId }), "INVALID_TRANSITION");
    await lender.as.mutation(api.loans.approve, { loanId });
    await expectAppError(lender.as.mutation(api.loans.approve, { loanId }), "INVALID_TRANSITION");
    await expectAppError(lender.as.mutation(api.loans.decline, { loanId }), "INVALID_TRANSITION");
    // Not started yet, so it can't be "returned"; it can be cancelled.
    await expectAppError(lender.as.mutation(api.loans.markReturned, { loanId }), "INVALID_TRANSITION");

    const declined = await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-25", endDate: "2026-06-25", status: "declined",
    });
    await expectAppError(lender.as.mutation(api.loans.approve, { loanId: declined }), "INVALID_TRANSITION");
  });

  it("lets the borrower withdraw a pending request but not the lender", async () => {
    const { lender, borrower, toolId } = await scenario();
    const loanId = await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-21" });
    await expectAppError(lender.as.mutation(api.loans.cancel, { loanId }), "FORBIDDEN");
    await borrower.as.mutation(api.loans.cancel, { loanId });
    const [loan] = await borrower.as.query(api.loans.myRequests, {});
    expect(loan).toMatchObject({ status: "cancelled", closeReason: "withdrawn_by_borrower", actions: [] });
  });

  it("allows cancelling an approved loan only before pickup", async () => {
    const { t, lender, borrower, toolId } = await scenario();
    const started = await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-14", endDate: "2026-06-16", status: "approved",
    });
    await expectAppError(borrower.as.mutation(api.loans.cancel, { loanId: started }), "INVALID_TRANSITION");
    const upcoming = await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-20", endDate: "2026-06-21", status: "approved",
    });
    await borrower.as.mutation(api.loans.cancel, { loanId: upcoming });
  });

  it("derives overdue from dates and offers the right actions to each side", async () => {
    const { t, lender, borrower, toolId } = await scenario();
    const loanId = await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-10", endDate: "2026-06-12", status: "approved",
    });
    const [asBorrower] = await borrower.as.query(api.loans.myRequests, {});
    expect(asBorrower).toMatchObject({ phase: "overdue", actions: [] });
    const [asLender] = await lender.as.query(api.loans.incoming, {});
    expect(asLender).toMatchObject({ phase: "overdue", actions: ["mark_returned"] });
    expect(await borrower.as.query(api.loans.navCounts, {})).toEqual({ incomingPending: 0, overdueBorrowed: 1 });

    await lender.as.mutation(api.loans.markReturned, { loanId });
    const detail = await borrower.as.query(api.loans.get, { loanId });
    expect(detail?.phase).toBe("returned");
  });

  it("keeps an overdue tool held until the lender marks it returned", async () => {
    // Today is 2026-06-15; the first loan was due back on the 12th and isn't marked returned.
    const { t, lender, borrower, neighbor, toolId } = await scenario();
    const overdue = await insertLoan(t, {
      toolId, lenderId: lender.id, borrowerId: borrower.id, startDate: "2026-06-10", endDate: "2026-06-12", status: "approved",
    });

    // Its dates have passed, but nobody can book the tool for today.
    await expectAppError(
      neighbor.as.mutation(api.loans.request, { toolId, startDate: "2026-06-15", endDate: "2026-06-16" }),
      "CONFLICT",
    );
    // Later dates can be requested, but not approved while the tool may still be out.
    const later = await neighbor.as.mutation(api.loans.request, { toolId, startDate: "2026-06-18", endDate: "2026-06-19" });
    await expectAppError(lender.as.mutation(api.loans.approve, { loanId: later }), "CONFLICT");

    await lender.as.mutation(api.loans.markReturned, { loanId: overdue });
    await lender.as.mutation(api.loans.approve, { loanId: later });
    const detail = await neighbor.as.query(api.loans.get, { loanId: later });
    expect(detail?.phase).toBe("upcoming");
  });

  it("records a timeline entry and queues an automation event for every change", async () => {
    const { t, lender, borrower, toolId } = await scenario();
    const loanId = await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-21" });
    await lender.as.mutation(api.loans.approve, { loanId });
    const detail = await borrower.as.query(api.loans.get, { loanId });
    expect(detail?.timeline.map((entry) => entry.kind)).toEqual(["loan.requested", "loan.approved"]);
    const events = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(events.map((event) => event.type)).toEqual(["loan.requested", "loan.approved"]);
  });
});
