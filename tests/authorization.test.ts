/**
 * Authorization boundaries, tested by calling Convex functions directly, the
 * way a malicious client could, without going through the UI.
 */
import { afterEach, describe, expect, it } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { createTool, createUser, expectAppError, insertLoan, setup, teardown, TODAY } from "./helpers";

afterEach(teardown);

const listing = {
  name: "Pressure washer",
  category: "cleaning" as const,
  condition: "good" as const,
  description: "1800W electric washer with a patio cleaner.",
};

describe("public data", () => {
  it("gives anonymous visitors tool names and categories only", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    await createTool(t, owner.id, { name: "Camping tent", category: "camping" });

    const tools = await t.query(api.tools.listPublic, {});
    expect(tools).toEqual([{ name: "Camping tent", category: "camping" }]);
    expect(Object.keys(tools[0]).sort()).toEqual(["category", "name"]);
  });

  it("searches public listings by name and category without exposing hidden listings", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    await createTool(t, owner.id, { name: "Cordless drill" });
    await createTool(t, owner.id, { name: "Drill bit set", category: "hand_tools" });
    const hidden = await createTool(t, owner.id, { name: "Hammer drill" });
    await t.run((ctx) => ctx.db.patch(hidden, { status: "in_review" }));

    expect(await t.query(api.tools.listPublic, { search: "drill", category: "power_tools" })).toEqual([
      { name: "Cordless drill", category: "power_tools" },
    ]);
  });

  it("shows visitors only the name and category of hand-picked listings that are live", async () => {
    const t = setup();
    const admin = await createUser(t, "admin", { role: "admin" });
    const owner = await createUser(t, "owner");
    const drill = await createTool(t, owner.id, { name: "Cordless drill" });
    const ladder = await createTool(t, owner.id, { name: "Folding ladder", category: "household" });
    await createTool(t, owner.id, { name: "Camping tent", category: "camping" });
    await admin.as.mutation(api.admin.setHandPicked, { toolId: drill, picked: true });
    await admin.as.mutation(api.admin.setHandPicked, { toolId: ladder, picked: true });
    await t.run((ctx) => ctx.db.patch(ladder, { status: "in_review" }));

    const picked = await t.query(api.tools.listHandPickedPublic, {});
    expect(picked).toEqual([{ name: "Cordless drill", category: "power_tools" }]);
    expect(Object.keys(picked[0]).sort()).toEqual(["category", "name"]);
    expect((await owner.as.query(api.tools.handPicked, {})).map((tool) => tool.name)).toEqual(["Cordless drill"]);
  });

  it("hides removed listings from the public list", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const toolId = await createTool(t, owner.id);
    await owner.as.mutation(api.tools.remove, { toolId });
    expect(await t.query(api.tools.listPublic, {})).toEqual([]);
  });

  it("refuses every member-only query and mutation without a session", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const toolId = await createTool(t, owner.id);
    await expectAppError(t.query(api.tools.browse, {}), "UNAUTHENTICATED");
    await expectAppError(t.query(api.loans.myRequests, {}), "UNAUTHENTICATED");
    await expectAppError(t.mutation(api.tools.create, listing), "UNAUTHENTICATED");
    await expectAppError(
      t.mutation(api.loans.request, { toolId, startDate: TODAY, endDate: TODAY }),
      "UNAUTHENTICATED",
    );
  });
});

describe("listing ownership", () => {
  it("lets an owner create, edit and remove their listing", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const toolId = await owner.as.mutation(api.tools.create, listing);
    await owner.as.mutation(api.tools.update, { toolId, ...listing, name: "Pressure washer 2000" });
    const mine = await owner.as.query(api.tools.mine, {});
    expect(mine.listed.map((tool) => tool.name)).toEqual(["Pressure washer 2000"]);
    await owner.as.mutation(api.tools.remove, { toolId });
    expect((await owner.as.query(api.tools.mine, {})).removed).toHaveLength(1);
  });

  it("stops other users editing or removing a listing, with the same error as a missing id", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const intruder = await createUser(t, "intruder");
    const toolId = await createTool(t, owner.id);
    await expectAppError(intruder.as.mutation(api.tools.update, { toolId, ...listing }), "NOT_FOUND");
    await expectAppError(intruder.as.mutation(api.tools.remove, { toolId }), "NOT_FOUND");
    const tool = await t.run((ctx) => ctx.db.get(toolId));
    expect(tool?.status).toBe("listed");
    expect(tool?.name).toBe("Cordless drill");
  });

  it("validates listing fields on the server", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, name: " x " }), "INVALID_INPUT");
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, description: "short" }), "INVALID_INPUT");
    await expect(
      // @ts-expect-error: a category outside the allowed set is rejected by the validator
      owner.as.mutation(api.tools.create, { ...listing, category: "weapons" }),
    ).rejects.toThrow(/Validator|validator/);
  });
});

describe("private borrowing activity", () => {
  it("only shows a loan to its lender, its borrower and admins", async () => {
    const t = setup();
    const lender = await createUser(t, "lender");
    const borrower = await createUser(t, "borrower");
    const stranger = await createUser(t, "stranger");
    const admin = await createUser(t, "admin", { role: "admin" });
    const toolId = await createTool(t, lender.id);
    const loanId = await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-21" });

    expect(await stranger.as.query(api.loans.get, { loanId })).toBeNull();
    expect((await lender.as.query(api.loans.get, { loanId }))?.perspective).toBe("lender");
    expect((await borrower.as.query(api.loans.get, { loanId }))?.perspective).toBe("borrower");
    const asAdmin = await admin.as.query(api.loans.get, { loanId });
    expect(asAdmin?.perspective).toBeNull();
    expect(asAdmin?.actions).toEqual([]);

    expect(await stranger.as.query(api.loans.myRequests, {})).toEqual([]);
    expect(await stranger.as.query(api.loans.incoming, {})).toEqual([]);
  });

  it("shares pickup instructions only with the participants while the booking is open", async () => {
    const t = setup();
    const lender = await createUser(t, "lender");
    const borrower = await createUser(t, "borrower");
    const admin = await createUser(t, "admin", { role: "admin" });
    const toolId = await createTool(t, lender.id);
    const loanId = await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-21" });
    const pickupNote = "Meet at the library entrance at 5 pm.";

    await expectAppError(borrower.as.mutation(api.loans.approve, { loanId, pickupNote }), "FORBIDDEN");
    await lender.as.mutation(api.loans.approve, { loanId, pickupNote });
    expect((await borrower.as.query(api.loans.get, { loanId }))?.pickupNote).toBe(pickupNote);
    expect((await lender.as.query(api.loans.get, { loanId }))?.pickupNote).toBe(pickupNote);
    expect((await admin.as.query(api.loans.get, { loanId }))?.pickupNote).toBeNull();
    await borrower.as.mutation(api.loans.cancel, { loanId });
    expect((await borrower.as.query(api.loans.get, { loanId }))?.pickupNote).toBeNull();
  });

  it("never exposes email addresses or full names to the other party", async () => {
    const t = setup();
    const lender = await createUser(t, "lender", { name: "Maya Chen" });
    const borrower = await createUser(t, "borrower", { name: "Tom Becker" });
    const toolId = await createTool(t, lender.id);
    const loanId = await borrower.as.mutation(api.loans.request, { toolId, startDate: "2026-06-20", endDate: "2026-06-21" });

    const incoming = await lender.as.query(api.loans.incoming, {});
    expect(incoming[0].otherPartyName).toBe("Tom B.");
    const detail = await borrower.as.query(api.loans.get, { loanId });
    expect(JSON.stringify(detail)).not.toContain("@example.com");
    expect(detail?.lenderName).toBe("Maya C.");
  });
});

describe("roles", () => {
  it("lets only admins hand-pick listings, and only live ones", async () => {
    const t = setup();
    const admin = await createUser(t, "admin", { role: "admin" });
    const owner = await createUser(t, "owner");
    const toolId = await createTool(t, owner.id);

    await expectAppError(owner.as.mutation(api.admin.setHandPicked, { toolId, picked: true }), "FORBIDDEN");
    await expectAppError(t.mutation(api.admin.setHandPicked, { toolId, picked: true }), "UNAUTHENTICATED");
    await t.run((ctx) => ctx.db.patch(toolId, { status: "in_review" }));
    await expectAppError(admin.as.mutation(api.admin.setHandPicked, { toolId, picked: true }), "INVALID_TRANSITION");
    await t.run((ctx) => ctx.db.patch(toolId, { status: "listed" }));
    await admin.as.mutation(api.admin.setHandPicked, { toolId, picked: true });
    expect(await t.query(api.tools.listHandPickedPublic, {})).toHaveLength(1);
  });

  it("opens the exact loans represented by the active and overdue filters", async () => {
    const t = setup();
    const admin = await createUser(t, "admin", { role: "admin" });
    const lender = await createUser(t, "lender");
    const borrower = await createUser(t, "borrower");
    const toolId = await createTool(t, lender.id);
    const approved = { toolId, lenderId: lender.id, borrowerId: borrower.id, status: "approved" as const };
    const overdue = await insertLoan(t, { ...approved, startDate: "2026-06-10", endDate: "2026-06-11" });
    const active = await insertLoan(t, { ...approved, startDate: TODAY, endDate: TODAY });
    await insertLoan(t, { ...approved, startDate: "2026-06-20", endDate: "2026-06-21" });

    const paginationOpts = { cursor: null, numItems: 10 };
    expect((await admin.as.query(api.admin.listLoans, { status: "active", paginationOpts })).page.map((row) => row._id)).toEqual([active]);
    expect((await admin.as.query(api.admin.listLoans, { status: "overdue", paginationOpts })).page.map((row) => row._id)).toEqual([overdue]);
  });

  it("doesn't let a user pass a role or trust flag when creating their profile", async () => {
    const t = setup();
    const user = t.withIdentity({ tokenIdentifier: "test|new", subject: "new", issuer: "test", name: "New Person" });
    await expect(
      // @ts-expect-error: ensureCurrent takes no arguments
      user.mutation(api.users.ensureCurrent, { role: "admin", isTrustedLender: true }),
    ).rejects.toThrow(/extra field|Validator/i);
    const id = await user.mutation(api.users.ensureCurrent, {});
    const profile = await t.run((ctx) => ctx.db.get(id));
    expect(profile).toMatchObject({ role: "user", isTrustedLender: false, name: "New Person" });
  });

  it("keeps admin functions closed to normal users", async () => {
    const t = setup();
    const user = await createUser(t, "user");
    const other = await createUser(t, "other");
    const toolId = await createTool(t, other.id);
    await expectAppError(user.as.mutation(api.admin.removeListing, { toolId, reason: "spam" }), "FORBIDDEN");
    await expectAppError(user.as.mutation(api.admin.setTrustedLender, { userId: user.id, trusted: true }), "FORBIDDEN");
    await expectAppError(
      user.as.query(api.admin.listLoans, { paginationOpts: { numItems: 10, cursor: null } }),
      "FORBIDDEN",
    );
    await expectAppError(user.as.query(api.admin.automationOverview, {}), "FORBIDDEN");
    await expectAppError(user.as.action(api.admin.triggerReminderRun, {}), "FORBIDDEN");
  });

  it("lets an admin mark a lender as trusted, but never themselves", async () => {
    const t = setup();
    const admin = await createUser(t, "admin", { role: "admin" });
    const lender = await createUser(t, "lender");
    await admin.as.mutation(api.admin.setTrustedLender, { userId: lender.id, trusted: true });
    expect((await t.run((ctx) => ctx.db.get(lender.id)))?.isTrustedLender).toBe(true);
    await expectAppError(admin.as.mutation(api.admin.setTrustedLender, { userId: admin.id, trusted: true }), "FORBIDDEN");

    const audit = await admin.as.query(api.admin.auditLog, {});
    expect(audit.map((entry) => entry.kind)).toContain("user.trusted");
  });

  it("provisions admins only through the internal CLI function", async () => {
    const t = setup();
    await createUser(t, "future-admin");
    await t.mutation(internal.users.setRole, { email: "future-admin@example.com", role: "admin" });
    const user = await t.run((ctx) =>
      ctx.db.query("users").withIndex("by_email", (q) => q.eq("email", "future-admin@example.com")).unique(),
    );
    expect(user?.role).toBe("admin");
  });
});

describe("admin moderation", () => {
  it("removes any listing, cancels open requests, and keeps a loan in progress open", async () => {
    const t = setup();
    const admin = await createUser(t, "admin", { role: "admin" });
    const owner = await createUser(t, "owner");
    const borrower = await createUser(t, "borrower");
    const toolId = await createTool(t, owner.id);
    const active = await insertLoan(t, {
      toolId, lenderId: owner.id, borrowerId: borrower.id, startDate: "2026-06-14", endDate: "2026-06-16", status: "approved",
    });
    const upcoming = await insertLoan(t, {
      toolId, lenderId: owner.id, borrowerId: borrower.id, startDate: "2026-06-20", endDate: "2026-06-21", status: "approved",
    });
    const pending = await insertLoan(t, {
      toolId, lenderId: owner.id, borrowerId: borrower.id, startDate: "2026-06-25", endDate: "2026-06-26", status: "pending",
    });

    await expectAppError(admin.as.mutation(api.admin.removeListing, { toolId, reason: "" }), "INVALID_INPUT");
    await admin.as.mutation(api.admin.removeListing, { toolId, reason: "Unsafe: frayed cable" });

    const statuses = await t.run(async (ctx) => ({
      tool: (await ctx.db.get(toolId))?.status,
      active: (await ctx.db.get(active))?.status,
      upcoming: (await ctx.db.get(upcoming))?.closeReason,
      pending: (await ctx.db.get(pending))?.closeReason,
    }));
    expect(statuses).toEqual({ tool: "removed", active: "approved", upcoming: "listing_removed", pending: "listing_removed" });

    // The return of the item still out on loan can still be recorded.
    await owner.as.mutation(api.loans.markReturned, { loanId: active });
    const loans = await admin.as.query(api.admin.listLoans, { paginationOpts: { numItems: 10, cursor: null } });
    expect(loans.page).toHaveLength(3);
  });

  it("blocks an owner from removing a listing that is lent out", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const borrower = await createUser(t, "borrower");
    const toolId = await createTool(t, owner.id);
    await insertLoan(t, {
      toolId, lenderId: owner.id, borrowerId: borrower.id, startDate: "2026-06-14", endDate: "2026-06-16", status: "approved",
    });
    await expectAppError(owner.as.mutation(api.tools.remove, { toolId }), "CONFLICT");
  });
});
