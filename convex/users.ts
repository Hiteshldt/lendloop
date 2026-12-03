import { v } from "convex/values";
import type { UserIdentity } from "convex/server";
import { internalMutation, mutation, query } from "./_generated/server";
import { getViewer } from "./lib/auth";
import { fail } from "./lib/errors";
import { logActivity } from "./lib/activity";
import { userRole } from "./lib/validators";

function displayName(identity: UserIdentity): string {
  const fromParts = [identity.givenName, identity.familyName].filter(Boolean).join(" ");
  const candidate = identity.name || fromParts || identity.nickname || identity.email?.split("@")[0];
  const cleaned = (candidate ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  return cleaned || "Neighbor";
}

/**
 * Creates or refreshes the signed-in user's profile from their verified token.
 * Takes no arguments on purpose: name and email come from Clerk, and role and
 * trust can't be set here at all.
 */
export const ensureCurrent = mutation({
  args: {},
  returns: v.id("users"),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) fail("UNAUTHENTICATED", "Please sign in to continue.");

    const name = displayName(identity);
    const email = identity.email?.trim().toLowerCase() || undefined;
    const existing = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (existing) {
      if (existing.name !== name || existing.email !== email) {
        await ctx.db.patch(existing._id, { name, email });
      }
      return existing._id;
    }
    return await ctx.db.insert("users", {
      tokenIdentifier: identity.tokenIdentifier,
      name,
      email,
      role: "user",
      isTrustedLender: false,
    });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    return {
      _id: viewer._id,
      name: viewer.name,
      role: viewer.role,
      isTrustedLender: viewer.isTrustedLender,
    };
  },
});

/**
 * Admin provisioning. Internal, so it can only be run by someone with deploy
 * access to the Convex project:
 *
 *   npx convex run users:setRole '{"email":"you@example.com","role":"admin"}'
 *
 * The user must have signed in once so their profile exists.
 */
export const setRole = internalMutation({
  args: { email: v.string(), role: userRole },
  handler: async (ctx, { email, role }) => {
    const normalized = email.trim().toLowerCase();
    const matches = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .take(2);
    if (matches.length === 0) {
      fail("NOT_FOUND", `No LendLoop user with email ${normalized}. Sign in once with that account first.`);
    }
    if (matches.length > 1) {
      fail("CONFLICT", "More than one user has that email. Set the role from the Convex dashboard instead.");
    }
    const user = matches[0];
    if (user.role !== role) {
      await ctx.db.patch(user._id, { role });
      await logActivity(ctx, {
        kind: "user.role_changed",
        audience: "admin",
        subjectUserId: user._id,
        detail: `${user.role} → ${role} (via CLI)`,
      });
    }
    return { userId: user._id, name: user.name, role };
  },
});
