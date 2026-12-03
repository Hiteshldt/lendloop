/**
 * Identity and role checks. Every public function gets the acting user from
 * the verified Clerk token through these helpers; no function accepts a user
 * id or role from the client as proof of identity.
 */
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { fail } from "./errors";

type AuthCtx = Pick<QueryCtx, "auth" | "db">;

export async function getViewer(ctx: AuthCtx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

export async function requireViewer(ctx: AuthCtx): Promise<Doc<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) fail("UNAUTHENTICATED", "Please sign in to continue.");
  const viewer = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
  if (!viewer) fail("UNAUTHENTICATED", "We're still setting up your account. Please refresh the page.");
  return viewer;
}

export function isAdmin(user: Doc<"users">): boolean {
  return user.role === "admin";
}

export function requireAdmin(user: Doc<"users">): void {
  if (!isAdmin(user)) fail("FORBIDDEN", "Only LendLoop administrators can do this.");
}

/** "Maya Chen" -> "Maya C." Other members only ever see this short form. */
export function publicName(user: Pick<Doc<"users">, "name">): string {
  const parts = user.name.trim().split(/\s+/);
  if (parts.length < 2) return parts[0] || "Neighbor";
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export function firstName(user: Pick<Doc<"users">, "name">): string {
  return user.name.trim().split(/\s+/)[0] || "Neighbor";
}
