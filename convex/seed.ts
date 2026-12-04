/**
 * Demo data. Internal functions, so they can only be run with deploy access:
 *
 *   npx convex run seed:demo
 *   npx convex run seed:linkAccount '{"email":"you@example.com"}'
 *
 * Demo photos are public-domain images served by the app itself
 * (public/demo, see CREDITS.md). `seed:demo` schedules `seed:attachDemoPhotos`,
 * which fetches them from LENDLOOP_APP_URL into Convex storage; if the app
 * isn't reachable yet, run it again later. Every demo listing has a photo
 * and a rough pickup area in Portland, Oregon (fictional neighbors, real
 * neighborhood names).
 *
 * Demo neighbors are fictional, use example.com addresses and can't sign in.
 * Dates are relative to today, so the overdue loan stays overdue. Seeding
 * writes rows directly and doesn't queue automation events, so it never sends
 * notifications.
 */
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import { closeOpenLoansForRemovedTool } from "./tools";
import { appUrl } from "./lib/config";
import { addDays, todayUtc } from "./lib/dates";
import { fail } from "./lib/errors";
import type { ActivityKind, LoanCloseReason, LoanStatus, ToolCategory, ToolCondition, ToolLocation } from "./lib/validators";

const NEIGHBORS = [
  { key: "maya", name: "Maya Chen", trusted: true },
  { key: "daniel", name: "Daniel Okafor", trusted: false },
  { key: "priya", name: "Priya Raman", trusted: false },
  { key: "tom", name: "Tom Becker", trusted: false },
  { key: "lucia", name: "Lucia Alvarez", trusted: true },
] as const;
type NeighborKey = (typeof NEIGHBORS)[number]["key"];

/** Each neighbor's rough pickup area, already on the ~1 km grid listings use. */
const AREAS: Record<NeighborKey, ToolLocation> = {
  maya: { area: "Hawthorne", lat: 45.51, lng: -122.63 },
  daniel: { area: "Richmond", lat: 45.5, lng: -122.62 },
  priya: { area: "Sellwood", lat: 45.47, lng: -122.65 },
  tom: { area: "Brooklyn", lat: 45.49, lng: -122.65 },
  lucia: { area: "Laurelhurst", lat: 45.53, lng: -122.62 },
};

/** The signed-in account's own demo listing (see linkAccount). */
const WRENCH = {
  name: "Socket wrench set",
  description: "SAE and metric sockets from 3/8 to 1 inch and 8 to 24 mm, with a ratchet and extension bar.",
  location: { area: "Buckman", lat: 45.52, lng: -122.65 },
};

/** Descriptions linkAccount has given the wrench, so refreshDemoListings recognizes older copies too. */
const WRENCH_DESCRIPTIONS = [
  WRENCH.description,
  "Metric and imperial sockets from 8 to 24 mm, with a ratchet and extension bar, in a case.",
];

type ToolSeed = {
  key: string;
  owner: NeighborKey;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  description: string;
  /** File in public/demo. */
  photo?: string;
};

const TOOLS: ToolSeed[] = [
  { key: "drill", owner: "maya", name: "Cordless drill", category: "power_tools", condition: "good",
    description: "18V drill/driver with two batteries, a charger and a basic bit set. Great for shelves and flat-pack furniture.", photo: "drill" },
  { key: "washer", owner: "daniel", name: "Pressure washer", category: "cleaning", condition: "good",
    description: "1800 PSI electric pressure washer with a patio cleaner attachment. Needs an outdoor outlet and a garden hose.", photo: "washer" },
  { key: "tent", owner: "priya", name: "Camping tent", category: "camping", condition: "like_new",
    description: "Four-person dome tent, used twice. Packs into a carry bag with stakes and a footprint.", photo: "tent" },
  { key: "sander", owner: "maya", name: "Electric sander", category: "power_tools", condition: "fair",
    description: "Orbital sander with dust bag. Comes with a few 80 and 120 grit discs; bring your own for big jobs.", photo: "sander" },
  { key: "trimmer", owner: "tom", name: "Garden trimmer", category: "garden", condition: "good",
    description: "Cordless hedge trimmer with a 20-inch blade. The battery lasts about 40 minutes.", photo: "trimmer" },
  { key: "ladder", owner: "lucia", name: "Folding ladder", category: "household", condition: "good",
    description: "Aluminum step ladder, reaches about 6 feet. Folds flat for carrying.", photo: "ladder" },
  { key: "mixer", owner: "priya", name: "Stand mixer", category: "kitchen", condition: "like_new",
    description: "5-quart stand mixer with whisk, paddle and dough hook. Perfect for holiday baking.", photo: "mixer" },
  { key: "jack", owner: "tom", name: "Car jack and axle stands", category: "automotive", condition: "good",
    description: "Scissor jack with a pair of axle stands. For tire changes and small jobs.", photo: "jack" },
  { key: "wheelbarrow", owner: "lucia", name: "Wheelbarrow", category: "garden", condition: "fair",
    description: "Sturdy wheelbarrow. The tire holds air fine, but check it before a big load.", photo: "wheelbarrow" },
  { key: "carpet", owner: "maya", name: "Carpet cleaner", category: "cleaning", condition: "good",
    description: "Wet and dry carpet cleaner with hose and attachments. Bring your own cleaning solution and rinse the tank after use, please.", photo: "carpet" },
];

type LoanSeed = {
  tool: string;
  borrower: NeighborKey;
  from: number;
  to: number;
  status: LoanStatus;
  reason?: LoanCloseReason;
  note?: string;
};

const LOANS: LoanSeed[] = [
  // Overdue: ended three days ago and not returned. The reminders workflow picks this up.
  { tool: "washer", borrower: "tom", from: -6, to: -3, status: "approved", note: "Cleaning the patio before the weekend." },
  { tool: "tent", borrower: "maya", from: -1, to: 3, status: "approved" },
  { tool: "drill", borrower: "lucia", from: 5, to: 7, status: "approved", note: "Putting up shelves in the hallway." },
  { tool: "drill", borrower: "daniel", from: 10, to: 11, status: "pending" },
  { tool: "ladder", borrower: "priya", from: 2, to: 4, status: "pending", note: "Need to clear the gutters, happy to collect." },
  { tool: "carpet", borrower: "lucia", from: -12, to: -9, status: "returned" },
  { tool: "trimmer", borrower: "priya", from: 1, to: 2, status: "declined", reason: "declined_by_lender" },
  { tool: "sander", borrower: "tom", from: 3, to: 4, status: "cancelled", reason: "withdrawn_by_borrower" },
];

async function insertLoan(
  ctx: MutationCtx,
  seed: { toolId: Id<"tools">; lenderId: Id<"users">; borrowerId: Id<"users"> } & Omit<LoanSeed, "tool" | "borrower">,
  today: string,
) {
  const now = Date.now();
  const closed = seed.status === "declined" || seed.status === "cancelled" || seed.status === "returned";
  const loanId = await ctx.db.insert("loans", {
    toolId: seed.toolId,
    lenderId: seed.lenderId,
    borrowerId: seed.borrowerId,
    startDate: addDays(today, seed.from),
    endDate: addDays(today, seed.to),
    note: seed.note,
    status: seed.status,
    closeReason: seed.reason,
    decidedAt: seed.status === "pending" ? undefined : now,
    returnedAt: seed.status === "returned" ? now : undefined,
    closedAt: closed ? now : undefined,
    updatedAt: now,
  });

  const timeline: { kind: ActivityKind; actorId?: Id<"users">; detail?: string }[] = [
    { kind: "loan.requested", actorId: seed.borrowerId },
  ];
  if (seed.status !== "pending" && !(seed.status === "cancelled" && seed.reason === "withdrawn_by_borrower")) {
    timeline.push({ kind: seed.status === "declined" ? "loan.declined" : "loan.approved", actorId: seed.lenderId, detail: seed.reason });
  }
  if (seed.status === "returned") timeline.push({ kind: "loan.returned", actorId: seed.lenderId });
  if (seed.status === "cancelled") timeline.push({ kind: "loan.cancelled", actorId: seed.borrowerId, detail: seed.reason });
  for (const entry of timeline) {
    await ctx.db.insert("activity", { ...entry, audience: "participants", loanId });
  }
  return loanId;
}

export const demo = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", "demo|maya"))
      .unique();
    if (existing) return { created: false, message: "Demo data already exists." };

    const today = todayUtc();
    const users = {} as Record<NeighborKey, Id<"users">>;
    for (const n of NEIGHBORS) {
      users[n.key] = await ctx.db.insert("users", {
        tokenIdentifier: `demo|${n.key}`,
        name: n.name,
        email: `${n.name.toLowerCase().replace(" ", ".")}@example.com`,
        role: "user",
        isTrustedLender: n.trusted,
        trustedAt: n.trusted ? Date.now() : undefined,
        isDemo: true,
      });
    }

    const tools: Record<string, { id: Id<"tools">; owner: Id<"users"> }> = {};
    for (const t of TOOLS) {
      const id = await ctx.db.insert("tools", {
        ownerId: users[t.owner],
        name: t.name,
        category: t.category,
        condition: t.condition,
        description: t.description,
        location: AREAS[t.owner],
        status: "listed",
        updatedAt: Date.now(),
      });
      tools[t.key] = { id, owner: users[t.owner] };
    }

    for (const l of LOANS) {
      const tool = tools[l.tool];
      await insertLoan(ctx, { ...l, toolId: tool.id, lenderId: tool.owner, borrowerId: users[l.borrower] }, today);
    }
    await ctx.scheduler.runAfter(0, internal.seed.attachDemoPhotos, {});
    return { created: true, users: NEIGHBORS.length, tools: TOOLS.length, loans: LOANS.length };
  },
});

/**
 * Gives a real (signed-in) account something to do: a listing with two
 * competing requests to approve or decline, a loan that is overdue, and an
 * upcoming one. Run after `seed:demo` and after signing in once.
 */
export const linkAccount = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const account = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email.trim().toLowerCase()))
      .unique();
    if (!account) fail("NOT_FOUND", "No user with that email. Sign in to LendLoop once first.");

    const neighbor = async (key: NeighborKey) => {
      const user = await ctx.db
        .query("users")
        .withIndex("by_token", (q) => q.eq("tokenIdentifier", `demo|${key}`))
        .unique();
      if (!user) fail("NOT_FOUND", "Run seed:demo first.");
      return user._id;
    };
    const findTool = async (ownerId: Id<"users">, name: string) =>
      (
        await ctx.db
          .query("tools")
          .withIndex("by_owner_and_status", (q) => q.eq("ownerId", ownerId).eq("status", "listed"))
          .collect()
      ).find((tool) => tool.name === name);

    if (await findTool(account._id, WRENCH.name)) {
      return { created: false, message: "This account already has demo activity." };
    }

    const today = todayUtc();
    const [priya, tom, lucia] = await Promise.all([neighbor("priya"), neighbor("tom"), neighbor("lucia")]);

    const wrenchId = await ctx.db.insert("tools", {
      ownerId: account._id,
      name: WRENCH.name,
      category: "hand_tools",
      condition: "good",
      description: WRENCH.description,
      location: WRENCH.location,
      status: "listed",
      updatedAt: Date.now(),
    });
    // Two overlapping requests: approving one automatically declines the other.
    await insertLoan(ctx, { toolId: wrenchId, lenderId: account._id, borrowerId: priya, from: 3, to: 5, status: "pending",
      note: "Swapping the wheels on my bike trailer." }, today);
    await insertLoan(ctx, { toolId: wrenchId, lenderId: account._id, borrowerId: tom, from: 4, to: 6, status: "pending" }, today);
    await ctx.scheduler.runAfter(0, internal.seed.attachDemoPhotos, {});

    const wheelbarrow = await findTool(lucia, "Wheelbarrow");
    if (wheelbarrow) {
      await insertLoan(ctx, { toolId: wheelbarrow._id, lenderId: lucia, borrowerId: account._id, from: -5, to: -2, status: "approved" }, today);
    }
    const mixer = await findTool(priya, "Stand mixer");
    if (mixer) {
      await insertLoan(ctx, { toolId: mixer._id, lenderId: priya, borrowerId: account._id, from: 4, to: 6, status: "approved" }, today);
    }
    return { created: true };
  },
});

const PHOTOS: Record<string, string> = {
  ...Object.fromEntries(TOOLS.filter((t) => t.photo).map((t) => [t.name, t.photo!])),
  [WRENCH.name]: "socket",
};

/** Demo listings that still need their photo. */
export const demoToolsWithoutPhotos = internalQuery({
  args: {},
  returns: v.array(v.object({ toolId: v.id("tools"), photo: v.string() })),
  handler: async (ctx) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_status", (q) => q.eq("status", "listed"))
      .take(500);
    return tools
      .filter((tool) => !tool.photoId && PHOTOS[tool.name])
      .map((tool) => ({ toolId: tool._id, photo: PHOTOS[tool.name] }));
  },
});

export const setDemoPhoto = internalMutation({
  args: { toolId: v.id("tools"), storageId: v.id("_storage") },
  returns: v.null(),
  handler: async (ctx, { toolId, storageId }) => {
    const tool = await ctx.db.get(toolId);
    if (!tool || tool.photoId) {
      await ctx.storage.delete(storageId);
      return null;
    }
    await ctx.db.patch(toolId, { photoId: storageId });
    return null;
  },
});

/** Fetches the bundled demo photos from the running app and attaches them. Safe to run repeatedly. */
export const attachDemoPhotos = internalAction({
  args: {},
  returns: v.object({ attached: v.number(), failed: v.number() }),
  handler: async (ctx) => {
    const todo = await ctx.runQuery(internal.seed.demoToolsWithoutPhotos, {});
    let attached = 0;
    let failed = 0;
    for (const { toolId, photo } of todo) {
      try {
        const response = await fetch(`${appUrl()}/demo/${photo}.jpg`, { signal: AbortSignal.timeout(10_000) });
        const type = response.headers.get("content-type") ?? "";
        if (!response.ok || !type.startsWith("image/")) throw new Error(`HTTP ${response.status}`);
        const storageId = await ctx.storage.store(await response.blob());
        await ctx.runMutation(internal.seed.setDemoPhoto, { toolId, storageId });
        attached++;
      } catch (error) {
        failed++;
        console.warn(`Demo photo ${photo} not attached: ${error instanceof Error ? error.message : "error"}`);
      }
    }
    return { attached, failed };
  },
});

/**
 * Brings existing demo data up to date with this file: descriptions and pickup
 * areas from TOOLS, and demo listings that are no longer in TOOLS are removed
 * (kept as rows, like any removed listing, so loan history still points at
 * them). Touches demo owners' listings, plus the pickup area of the linked
 * account's demo wrench.
 */
export const refreshDemoListings = internalMutation({
  args: {},
  returns: v.object({ updated: v.number(), located: v.number(), removed: v.number() }),
  handler: async (ctx) => {
    const today = todayUtc();
    let updated = 0;
    let located = 0;
    let removed = 0;
    for (const n of NEIGHBORS) {
      const owner = await ctx.db
        .query("users")
        .withIndex("by_token", (q) => q.eq("tokenIdentifier", `demo|${n.key}`))
        .unique();
      if (!owner?.isDemo) continue;
      const tools = await ctx.db
        .query("tools")
        .withIndex("by_owner_and_status", (q) => q.eq("ownerId", owner._id).eq("status", "listed"))
        .collect();
      for (const tool of tools) {
        const seed = TOOLS.find((t) => t.name === tool.name && t.owner === n.key);
        if (!seed) {
          await closeOpenLoansForRemovedTool(ctx, tool._id, today);
          await ctx.db.patch(tool._id, { status: "removed", removedAt: Date.now(), removedBy: "owner", updatedAt: Date.now() });
          removed++;
          continue;
        }
        if (seed.description !== tool.description) {
          await ctx.db.patch(tool._id, { description: seed.description, updatedAt: Date.now() });
          updated++;
        }
        if (!tool.location) {
          await ctx.db.patch(tool._id, { location: AREAS[n.key] });
          located++;
        }
      }
    }
    const wrenches = (
      await ctx.db
        .query("tools")
        .withIndex("by_status", (q) => q.eq("status", "listed"))
        .take(500)
    ).filter((tool) => tool.name === WRENCH.name && WRENCH_DESCRIPTIONS.includes(tool.description));
    for (const wrench of wrenches) {
      if (wrench.description !== WRENCH.description) {
        await ctx.db.patch(wrench._id, { description: WRENCH.description, updatedAt: Date.now() });
        updated++;
      }
      if (!wrench.location) {
        await ctx.db.patch(wrench._id, { location: WRENCH.location });
        located++;
      }
    }
    return { updated, located, removed };
  },
});
