/**
 * Listing review: auto-approve publishes straight away; with manual review
 * on, new and edited listings wait, hidden from everyone but their owner and
 * admins, until an admin approves or removes them. Only admins can change
 * the setting or approve.
 */
import { afterEach, describe, expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { createTool, createUser, expectAppError, setup, teardown, TODAY, type TestConvex } from "./helpers";

afterEach(teardown);

const listing = {
  name: "Ladder",
  category: "household" as const,
  condition: "good" as const,
  description: "Three-section aluminium ladder, 6 m extended.",
};

async function withManualReview(t: TestConvex) {
  const admin = await createUser(t, "admin", { role: "admin" });
  await admin.as.mutation(api.admin.setListingReview, { mode: "manual" });
  return admin;
}

describe("listing review", () => {
  it("publishes straight away by default", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    expect(await owner.as.query(api.tools.postingRules, {})).toEqual({ review: "auto", maxPhotos: 5 });
    await owner.as.mutation(api.tools.create, listing);
    expect(await t.query(api.tools.listPublic, {})).toEqual([{ name: "Ladder", category: "household" }]);
  });

  it("holds new listings for review when manual review is on", async () => {
    const t = setup();
    const admin = await withManualReview(t);
    const owner = await createUser(t, "owner");
    const borrower = await createUser(t, "borrower");
    expect((await owner.as.query(api.tools.postingRules, {})).review).toBe("manual");

    const toolId = await owner.as.mutation(api.tools.create, listing);
    expect(await t.query(api.tools.listPublic, {})).toEqual([]);
    expect(await borrower.as.query(api.tools.browse, {})).toEqual([]);
    expect(await borrower.as.query(api.tools.get, { toolId })).toBeNull();
    await expectAppError(
      borrower.as.mutation(api.loans.request, { toolId, startDate: TODAY, endDate: TODAY }),
      "NOT_FOUND",
    );

    // The owner and admins still see it.
    expect((await owner.as.query(api.tools.get, { toolId }))?.status).toBe("in_review");
    expect((await owner.as.query(api.tools.mine, {})).listed.map((tool) => tool.status)).toEqual(["in_review"]);
    expect(await admin.as.query(api.admin.listingReview, {})).toEqual({ mode: "manual", waiting: 1 });
    const queue = await admin.as.query(api.admin.listListings, { status: "in_review" });
    expect(queue.map((tool) => tool.name)).toEqual(["Ladder"]);

    await admin.as.mutation(api.admin.approveListing, { toolId });
    expect(await borrower.as.query(api.tools.get, { toolId })).not.toBeNull();
    await borrower.as.mutation(api.loans.request, { toolId, startDate: TODAY, endDate: TODAY });
    await expectAppError(admin.as.mutation(api.admin.approveListing, { toolId }), "INVALID_TRANSITION");
  });

  it("re-reviews a listing whose words change, but not one whose pickup area moves", async () => {
    const t = setup();
    await withManualReview(t);
    const owner = await createUser(t, "owner");
    const toolId = await createTool(t, owner.id, { name: "Ladder", category: "household" });
    const current = (await owner.as.query(api.tools.get, { toolId }))!;
    const fields = { name: current.name, category: current.category, condition: current.condition, description: current.description };

    await owner.as.mutation(api.tools.update, {
      toolId,
      ...fields,
      location: { lat: 51.5, lng: -0.12, area: "Camden" },
    });
    expect((await owner.as.query(api.tools.get, { toolId }))?.status).toBe("listed");

    await owner.as.mutation(api.tools.update, { toolId, ...fields, description: "Now with a stand-off bracket." });
    expect((await owner.as.query(api.tools.get, { toolId }))?.status).toBe("in_review");
  });

  it("rejects a listing by removing it with a reason the owner can see", async () => {
    const t = setup();
    const admin = await withManualReview(t);
    const owner = await createUser(t, "owner");
    const toolId = await owner.as.mutation(api.tools.create, listing);
    await admin.as.mutation(api.admin.removeListing, { toolId, reason: "Not a tool" });
    const mine = await owner.as.query(api.tools.mine, {});
    expect(mine.listed).toEqual([]);
    expect(mine.removed[0]?.removalReason).toBe("Not a tool");
  });

  it("counts listings waiting for review towards the owner's limit", async () => {
    const t = setup();
    await withManualReview(t);
    const owner = await createUser(t, "owner");
    for (let i = 0; i < 30; i++) await owner.as.mutation(api.tools.create, { ...listing, name: `Ladder ${i}` });
    await expectAppError(owner.as.mutation(api.tools.create, listing), "LIMIT_REACHED");
  });

  it("lets only admins change the setting or approve", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const toolId = await owner.as.mutation(api.tools.create, listing);
    await expectAppError(owner.as.mutation(api.admin.setListingReview, { mode: "manual" }), "FORBIDDEN");
    await expectAppError(owner.as.mutation(api.admin.approveListing, { toolId }), "FORBIDDEN");
    await expectAppError(owner.as.query(api.admin.listingReview, {}), "FORBIDDEN");
  });

  it("keeps waiting listings in the queue when manual review is turned off", async () => {
    const t = setup();
    const admin = await withManualReview(t);
    const owner = await createUser(t, "owner");
    await owner.as.mutation(api.tools.create, listing);
    await admin.as.mutation(api.admin.setListingReview, { mode: "auto" });
    expect(await admin.as.query(api.admin.listingReview, {})).toEqual({ mode: "auto", waiting: 1 });
    await owner.as.mutation(api.tools.create, { ...listing, name: "Step ladder" });
    expect(await t.query(api.tools.listPublic, {})).toEqual([{ name: "Step ladder", category: "household" }]);
  });

  it("sums up what needs attention for admins only", async () => {
    const t = setup();
    const admin = await withManualReview(t);
    const owner = await createUser(t, "owner");
    await owner.as.mutation(api.tools.create, listing);
    await createTool(t, owner.id);
    const summary = await admin.as.query(api.admin.overview, {});
    expect(summary).toMatchObject({ review: "manual", waitingReview: 1, activeListings: 1, awaitingReply: 0, overdue: 0 });
    await expectAppError(owner.as.query(api.admin.overview, {}), "FORBIDDEN");
  });
});
