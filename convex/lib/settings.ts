import type { QueryCtx } from "../_generated/server";
import type { ListingReviewMode } from "./validators";

/**
 * Whether new and edited listings need an admin's approval. Defaults to
 * "auto" (they go live straight away) until an admin changes it.
 */
export async function listingReviewMode(ctx: Pick<QueryCtx, "db">): Promise<ListingReviewMode> {
  const settings = await ctx.db.query("appSettings").first();
  return settings?.listingReview ?? "auto";
}
