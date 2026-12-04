import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { userMutation, userQuery } from "./lib/functions";
import { isAdmin, publicName } from "./lib/auth";
import { fail } from "./lib/errors";
import { LIMITS } from "./lib/domain";
import { heldRange, todayUtc } from "./lib/dates";
import { loanPhase } from "./lib/lifecycle";
import { cleanMultiline, cleanText } from "./lib/sanitize";
import { closeLoan } from "./lib/loanOps";
import { approximateLocation } from "./lib/location";
import { toolCategory, toolCondition, toolLocation } from "./lib/validators";
import { listingReviewMode } from "./lib/settings";
import { photosOf, photoUrl, photoUrlsOf, setListingPhotos } from "./photos";

const PUBLIC_LIMIT = 48;
const BROWSE_LIMIT = 100;

/**
 * Public, unauthenticated listing for the landing page. Returns name and
 * category only: no ids, owners, descriptions or availability. The shape is
 * built field by field, so adding a column to `tools` can't leak it here.
 */
export const listPublic = query({
  args: { search: v.optional(v.string()), category: v.optional(toolCategory) },
  returns: v.array(v.object({ name: v.string(), category: toolCategory })),
  handler: async (ctx, { search, category }) => {
    const term = search ? cleanText(search).slice(0, 60) : "";
    const tools = term
      ? await ctx.db.query("tools").withSearchIndex("search_name", (q) => {
          const matches = q.search("name", term).eq("status", "listed");
          return category ? matches.eq("category", category) : matches;
        }).take(PUBLIC_LIMIT)
      : category
        ? await ctx.db.query("tools").withIndex("by_status_and_category", (q) =>
            q.eq("status", "listed").eq("category", category),
          ).order("desc").take(PUBLIC_LIMIT)
        : await ctx.db.query("tools").withIndex("by_status", (q) =>
            q.eq("status", "listed"),
          ).order("desc").take(PUBLIC_LIMIT);
    return tools.map((tool) => ({ name: tool.name, category: tool.category }));
  },
});

type Availability =
  | { state: "available" }
  | { state: "booked_soon"; from: string }
  | { state: "on_loan"; until: string | null };

async function approvedLoansFor(ctx: QueryCtx, toolId: Id<"tools">) {
  return await ctx.db
    .query("loans")
    .withIndex("by_tool_and_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .collect();
}

/**
 * Availability comes from real approved loans. Other members see dates only,
 * never who is borrowing, and never whether a loan is overdue.
 */
function availabilityFrom(loans: Doc<"loans">[], today: string): Availability {
  const current = loans.find((loan) => loan.startDate <= today);
  if (current) {
    const overdue = loanPhase(current, today) === "overdue";
    return { state: "on_loan", until: overdue ? null : current.endDate };
  }
  const upcoming = loans.map((loan) => loan.startDate).sort()[0];
  return upcoming ? { state: "booked_soon", from: upcoming } : { state: "available" };
}

/**
 * What a member's tool card shows: no description, no exact location, and
 * the owner only as "Maya C." with their Trusted Lender badge.
 */
async function memberCards(ctx: QueryCtx & { viewer: Doc<"users"> }, tools: Doc<"tools">[]) {
  const today = todayUtc();
  const owners = new Map<Id<"users">, Doc<"users"> | null>();
  return await Promise.all(
    tools.map(async (tool) => {
      if (!owners.has(tool.ownerId)) owners.set(tool.ownerId, await ctx.db.get(tool.ownerId));
      const owner = owners.get(tool.ownerId);
      return {
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        photoUrl: await photoUrl(ctx, tool.photoId),
        area: tool.location?.area ?? null,
        isOwn: tool.ownerId === ctx.viewer._id,
        owner: {
          name: owner ? publicName(owner) : "A neighbor",
          isTrustedLender: owner?.isTrustedLender ?? false,
        },
        availability: availabilityFrom(await approvedLoansFor(ctx, tool._id), today),
      };
    }),
  );
}

/** Live listings an admin hand-picked, most recently picked first. */
async function handPickedTools(ctx: QueryCtx) {
  const picked = await ctx.db
    .query("tools")
    .withIndex("by_hand_picked", (q) => q.gt("handPickedAt", 0))
    .order("desc")
    .take(LIMITS.maxHandPicked * 2);
  return picked.filter((tool) => tool.status === "listed").slice(0, LIMITS.maxHandPicked);
}

/** The home page's "Hand-picked" row for visitors: name and category only, like listPublic. */
export const listHandPickedPublic = query({
  args: {},
  returns: v.array(v.object({ name: v.string(), category: toolCategory })),
  handler: async (ctx) => {
    const tools = await handPickedTools(ctx);
    return tools.map((tool) => ({ name: tool.name, category: tool.category }));
  },
});

/** The same row for members, as Browse cards. */
export const handPicked = userQuery({
  args: {},
  handler: async (ctx) => await memberCards(ctx, await handPickedTools(ctx)),
});

export const browse = userQuery({
  args: {
    category: v.optional(toolCategory),
    search: v.optional(v.string()),
  },
  handler: async (ctx, { category, search }) => {
    const term = search ? cleanText(search).slice(0, 60) : "";
    let tools: Doc<"tools">[];
    if (term) {
      tools = await ctx.db
        .query("tools")
        .withSearchIndex("search_name", (q) => {
          const base = q.search("name", term).eq("status", "listed");
          return category ? base.eq("category", category) : base;
        })
        .take(BROWSE_LIMIT);
    } else if (category) {
      tools = await ctx.db
        .query("tools")
        .withIndex("by_status_and_category", (q) => q.eq("status", "listed").eq("category", category))
        .order("desc")
        .take(BROWSE_LIMIT);
    } else {
      tools = await ctx.db
        .query("tools")
        .withIndex("by_status", (q) => q.eq("status", "listed"))
        .order("desc")
        .take(BROWSE_LIMIT);
    }

    return await memberCards(ctx, tools);
  },
});

/** Full details for the tool page, plus the viewer's own open requests for it. */
export const get = userQuery({
  args: { toolId: v.string() },
  handler: async (ctx, { toolId }) => {
    const id = ctx.db.normalizeId("tools", toolId);
    const tool = id ? await ctx.db.get(id) : null;
    const isOwner = tool?.ownerId === ctx.viewer._id;
    // Listings in review or removed stay visible to their owner and to admins only.
    if (!tool || (tool.status !== "listed" && !isOwner && !isAdmin(ctx.viewer))) return null;

    const today = todayUtc();
    const owner = await ctx.db.get(tool.ownerId);
    const approved = await approvedLoansFor(ctx, tool._id);
    // Every approved loan is upcoming, ongoing or not yet returned, so all of them block dates.
    // heldRange shows an overdue loan as ongoing through today, without saying it's overdue.
    const booked = approved
      .map((loan) => heldRange(loan, today))
      .sort((a, b) => a.startDate.localeCompare(b.startDate));

    const myRequests = (
      await ctx.db
        .query("loans")
        .withIndex("by_borrower", (q) => q.eq("borrowerId", ctx.viewer._id))
        .order("desc")
        .take(200)
    )
      .filter((loan) => loan.toolId === tool._id && (loan.status === "pending" || loan.status === "approved"))
      .map((loan) => ({
        _id: loan._id,
        status: loan.status,
        startDate: loan.startDate,
        endDate: loan.endDate,
      }));

    return {
      _id: tool._id,
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      description: tool.description,
      photoUrl: await photoUrl(ctx, tool.photoId),
      // Every photo, cover first. Only the owner gets the refs the edit form sends back.
      photos: (await photoUrlsOf(ctx, tool)).map((photo) => ({ url: photo.url, ref: isOwner ? photo.ref : null })),
      location: tool.location ?? null,
      status: tool.status,
      isOwner,
      owner: {
        name: owner ? publicName(owner) : "A neighbor",
        isTrustedLender: owner?.isTrustedLender ?? false,
        memberSince: owner?._creationTime ?? null,
      },
      availability: availabilityFrom(approved, today),
      booked,
      myRequests,
      today,
    };
  },
});

/** The viewer's own listings with what's happening on each. */
export const mine = userQuery({
  args: {},
  handler: async (ctx) => {
    const today = todayUtc();
    const [listed, inReview, removed] = await Promise.all([
      ctx.db
        .query("tools")
        .withIndex("by_owner_and_status", (q) => q.eq("ownerId", ctx.viewer._id).eq("status", "listed"))
        .order("desc")
        .collect(),
      ctx.db
        .query("tools")
        .withIndex("by_owner_and_status", (q) => q.eq("ownerId", ctx.viewer._id).eq("status", "in_review"))
        .order("desc")
        .collect(),
      ctx.db
        .query("tools")
        .withIndex("by_owner_and_status", (q) => q.eq("ownerId", ctx.viewer._id).eq("status", "removed"))
        .order("desc")
        .take(20),
    ]);

    const describe = async (tool: Doc<"tools">) => {
      const [approved, pending] = await Promise.all([
        approvedLoansFor(ctx, tool._id),
        ctx.db
          .query("loans")
          .withIndex("by_tool_and_status", (q) => q.eq("toolId", tool._id).eq("status", "pending"))
          .collect(),
      ]);
      const current = approved.find((loan) => loan.startDate <= today);
      const borrower = current ? await ctx.db.get(current.borrowerId) : null;
      return {
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        description: tool.description,
        photoUrl: await photoUrl(ctx, tool.photoId),
        area: tool.location?.area ?? null,
        status: tool.status,
        removedBy: tool.removedBy,
        removalReason: tool.removalReason,
        pendingRequests: pending.filter((loan) => loan.endDate >= today).length,
        upcomingLoans: approved.filter((loan) => loan.startDate > today).length,
        currentLoan: current
          ? {
              _id: current._id,
              borrowerName: borrower ? publicName(borrower) : "A neighbor",
              endDate: current.endDate,
              isOverdue: current.endDate < today,
            }
          : null,
      };
    };

    return {
      // Listings waiting for review come first, so their owner sees what's pending.
      listed: await Promise.all([...inReview, ...listed].map(describe)),
      removed: await Promise.all(removed.map(describe)),
    };
  },
});

function validateListing(input: { name: string; description: string }) {
  const name = cleanText(input.name);
  const description = cleanMultiline(input.description);
  if (name.length < LIMITS.toolName.min || name.length > LIMITS.toolName.max) {
    fail("INVALID_INPUT", `Tool name must be between ${LIMITS.toolName.min} and ${LIMITS.toolName.max} characters.`);
  }
  if (description.length < LIMITS.toolDescription.min || description.length > LIMITS.toolDescription.max) {
    fail(
      "INVALID_INPUT",
      `Description must be between ${LIMITS.toolDescription.min} and ${LIMITS.toolDescription.max} characters.`,
    );
  }
  return { name, description };
}

/** What the listing form needs to know before someone publishes. */
export const postingRules = userQuery({
  args: {},
  returns: v.object({ review: v.union(v.literal("auto"), v.literal("manual")), maxPhotos: v.number() }),
  handler: async (ctx) => ({ review: await listingReviewMode(ctx), maxPhotos: LIMITS.maxPhotosPerListing }),
});

/** Listings that count towards an owner's limit: live ones and ones waiting for review. */
async function openListingCount(ctx: QueryCtx, ownerId: Id<"users">) {
  const [listed, inReview] = await Promise.all(
    (["listed", "in_review"] as const).map((status) =>
      ctx.db
        .query("tools")
        .withIndex("by_owner_and_status", (q) => q.eq("ownerId", ownerId).eq("status", status))
        .take(LIMITS.maxActiveListingsPerOwner),
    ),
  );
  return listed.length + inReview.length;
}

const listingFields = {
  name: v.string(),
  category: toolCategory,
  condition: toolCondition,
  description: v.string(),
  /** Rounded to about a kilometer before it's stored. Omit on update to keep the current one. */
  location: v.optional(toolLocation),
};

/** Storage ids of new uploads, or refs of current photos (on update), in display order. */
const photoList = v.optional(v.array(v.string()));

/**
 * Publishes a listing. With manual review on, it waits as `in_review` until
 * an admin approves it, and nobody else can see or request it meanwhile.
 */
export const create = userMutation({
  args: { ...listingFields, photos: photoList },
  returns: v.id("tools"),
  handler: async (ctx, args) => {
    const { name, description } = validateListing(args);
    if ((await openListingCount(ctx, ctx.viewer._id)) >= LIMITS.maxActiveListingsPerOwner) {
      fail("LIMIT_REACHED", `You can have up to ${LIMITS.maxActiveListingsPerOwner} active listings.`);
    }
    const toolId = await ctx.db.insert("tools", {
      ownerId: ctx.viewer._id,
      name,
      description,
      category: args.category,
      condition: args.condition,
      location: args.location ? approximateLocation(args.location) : undefined,
      status: (await listingReviewMode(ctx)) === "manual" ? "in_review" : "listed",
      updatedAt: Date.now(),
    });
    if (args.photos?.length) {
      const tool = await ctx.db.get(toolId);
      if (tool) await setListingPhotos(ctx, tool, args.photos);
    }
    return toolId;
  },
});

async function requireOwnedOpenTool(ctx: QueryCtx, toolId: Id<"tools">, viewerId: Id<"users">) {
  const tool = await ctx.db.get(toolId);
  // Same response for "missing" and "not yours", so ids can't be probed.
  if (!tool || tool.ownerId !== viewerId) fail("NOT_FOUND", "We couldn't find that listing.");
  if (tool.status === "removed") fail("INVALID_TRANSITION", "This listing has been removed.");
  return tool;
}

export const update = userMutation({
  args: {
    toolId: v.id("tools"),
    ...listingFields,
    /** Omit to keep the photos as they are; otherwise the full new list (an empty list removes them all). */
    photos: photoList,
  },
  returns: v.null(),
  handler: async (ctx, { toolId, photos, ...args }) => {
    const tool = await requireOwnedOpenTool(ctx, toolId, ctx.viewer._id);
    const { name, description } = validateListing(args);
    // With manual review on, a listing whose words or photos change is checked
    // again before it's shown. Moving the pickup area alone doesn't need it.
    const currentRefs = new Set((await photosOf(ctx, tool)).map((photo) => photo.ref));
    const changed =
      name !== tool.name ||
      description !== tool.description ||
      args.category !== tool.category ||
      args.condition !== tool.condition ||
      (photos ?? []).some((item) => !currentRefs.has(item));
    const review = changed && (await listingReviewMode(ctx)) === "manual";
    await ctx.db.patch(toolId, {
      name,
      description,
      category: args.category,
      condition: args.condition,
      ...(args.location ? { location: approximateLocation(args.location) } : {}),
      ...(review ? { status: "in_review" as const } : {}),
      updatedAt: Date.now(),
    });
    if (photos !== undefined) await setListingPhotos(ctx, tool, photos);
    return null;
  },
});

/**
 * Closes the requests a removed listing can no longer honour. Approved loans
 * that have already started are kept: the item is out in the world and its
 * return still has to be recorded.
 */
export async function closeOpenLoansForRemovedTool(ctx: MutationCtx, toolId: Id<"tools">, today: string) {
  const [pending, approved] = await Promise.all([
    ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", toolId).eq("status", "pending"))
      .collect(),
    ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
      .collect(),
  ]);
  for (const loan of pending) {
    await closeLoan(ctx, loan, { status: "cancelled", reason: "listing_removed" });
  }
  for (const loan of approved.filter((l) => l.startDate > today)) {
    await closeLoan(ctx, loan, { status: "cancelled", reason: "listing_removed" });
  }
}

/**
 * Owners "delete" by removing: the row stays so loan history keeps pointing at
 * a real tool. Removal is refused while the item is lent out or booked, so an
 * owner can't erase a responsibility they've already agreed to.
 */
export const remove = userMutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    await requireOwnedOpenTool(ctx, toolId, ctx.viewer._id);
    const today = todayUtc();
    const approved = await approvedLoansFor(ctx, toolId);
    if (approved.some((loan) => loan.startDate <= today)) {
      fail("CONFLICT", "This tool is currently lent out. Mark it as returned before removing the listing.");
    }
    if (approved.length > 0) {
      fail("CONFLICT", "This tool has an approved upcoming loan. Cancel that loan first, then remove the listing.");
    }
    await closeOpenLoansForRemovedTool(ctx, toolId, today);
    await ctx.db.patch(toolId, {
      status: "removed",
      removedAt: Date.now(),
      removedBy: "owner",
      updatedAt: Date.now(),
    });
    return null;
  },
});
