/**
 * Demo data. Internal functions, so they can only be run with deploy access:
 *
 *   npx convex run seed:demo
 *   npx convex run seed:linkAccount '{"email":"you@example.com"}'
 *
 * Demo neighbours are fictional, use example.com addresses and can't sign in.
 * Dates are relative to today, so the overdue loan stays overdue. Seeding
 * writes rows directly and doesn't queue automation events, so it never sends
 * notifications.
 */
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { addDays, todayUtc } from "./lib/dates";
import { fail } from "./lib/errors";
import type { ActivityKind, LoanCloseReason, LoanStatus, ToolCategory, ToolCondition } from "./lib/validators";

const NEIGHBOURS = [
  { key: "maya", name: "Maya Chen", trusted: true },
  { key: "daniel", name: "Daniel Okafor", trusted: false },
  { key: "priya", name: "Priya Raman", trusted: false },
  { key: "tom", name: "Tom Becker", trusted: false },
  { key: "lucia", name: "Lucia Alvarez", trusted: true },
] as const;
type NeighbourKey = (typeof NEIGHBOURS)[number]["key"];

type ToolSeed = {
  key: string;
  owner: NeighbourKey;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  description: string;
};

const TOOLS: ToolSeed[] = [
  { key: "drill", owner: "maya", name: "Cordless drill", category: "power_tools", condition: "good",
    description: "18V drill/driver with two batteries, a charger and a basic bit set. Great for shelves and flat-pack furniture." },
  { key: "washer", owner: "daniel", name: "Pressure washer", category: "cleaning", condition: "good",
    description: "1800W electric pressure washer with a patio cleaner attachment. Needs an outdoor socket and a garden hose." },
  { key: "tent", owner: "priya", name: "Camping tent", category: "camping", condition: "like_new",
    description: "Four-person dome tent, used twice. Packs into a carry bag with pegs and a groundsheet." },
  { key: "sander", owner: "maya", name: "Electric sander", category: "power_tools", condition: "fair",
    description: "Orbital sander with dust bag. Comes with a few 80 and 120 grit sheets; bring your own for big jobs." },
  { key: "trimmer", owner: "tom", name: "Garden trimmer", category: "garden", condition: "good",
    description: "Cordless hedge trimmer with a 50 cm blade. The battery lasts about 40 minutes." },
  { key: "tilecutter", owner: "daniel", name: "Tile cutter", category: "hand_tools", condition: "well_used",
    description: "Manual tile cutter for ceramic and porcelain tiles up to 60 cm. Scoring wheel replaced last year." },
  { key: "ladder", owner: "lucia", name: "Folding ladder", category: "household", condition: "good",
    description: "Aluminium multi-position ladder, reaches about 3.5 m. It's heavy, so bring a car or a friend." },
  { key: "mixer", owner: "priya", name: "Stand mixer", category: "kitchen", condition: "like_new",
    description: "5-litre stand mixer with whisk, paddle and dough hook. Perfect for holiday baking." },
  { key: "jack", owner: "tom", name: "Car jack and axle stands", category: "automotive", condition: "good",
    description: "2-ton trolley jack with a pair of axle stands. For tyre changes and small jobs." },
  { key: "wheelbarrow", owner: "lucia", name: "Wheelbarrow", category: "garden", condition: "fair",
    description: "Sturdy steel wheelbarrow. The tyre holds air fine, but check it before a big load." },
  { key: "carpet", owner: "maya", name: "Carpet cleaner", category: "cleaning", condition: "good",
    description: "Upright carpet washer. Bring your own cleaning solution and rinse the tank after use, please." },
];

type LoanSeed = {
  tool: string;
  borrower: NeighbourKey;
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
  { tool: "tilecutter", borrower: "lucia", from: -12, to: -9, status: "returned" },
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
    const users = {} as Record<NeighbourKey, Id<"users">>;
    for (const n of NEIGHBOURS) {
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
        status: "listed",
        updatedAt: Date.now(),
      });
      tools[t.key] = { id, owner: users[t.owner] };
    }

    for (const l of LOANS) {
      const tool = tools[l.tool];
      await insertLoan(ctx, { ...l, toolId: tool.id, lenderId: tool.owner, borrowerId: users[l.borrower] }, today);
    }
    return { created: true, users: NEIGHBOURS.length, tools: TOOLS.length, loans: LOANS.length };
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

    const neighbour = async (key: NeighbourKey) => {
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

    if (await findTool(account._id, "Socket wrench set")) {
      return { created: false, message: "This account already has demo activity." };
    }

    const today = todayUtc();
    const [priya, tom, lucia] = await Promise.all([neighbour("priya"), neighbour("tom"), neighbour("lucia")]);

    const wrenchId = await ctx.db.insert("tools", {
      ownerId: account._id,
      name: "Socket wrench set",
      category: "hand_tools",
      condition: "good",
      description: "Metric and imperial sockets from 8 to 24 mm, with a ratchet and extension bar, in a case.",
      status: "listed",
      updatedAt: Date.now(),
    });
    // Two overlapping requests: approving one automatically declines the other.
    await insertLoan(ctx, { toolId: wrenchId, lenderId: account._id, borrowerId: priya, from: 3, to: 5, status: "pending",
      note: "Swapping the wheels on my bike trailer." }, today);
    await insertLoan(ctx, { toolId: wrenchId, lenderId: account._id, borrowerId: tom, from: 4, to: 6, status: "pending" }, today);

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
