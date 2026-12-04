/**
 * Listing photos, kept in Convex file storage.
 *
 *   browser: resize + re-encode as JPEG (drops EXIF, including GPS location)
 *        ──POST──▶ one-time upload URL from `generateUploadUrl`
 *        ──storage id──▶ tools.create / tools.update, which validate it here
 *
 * A photo belongs to exactly one listing. Storage ids are never sent to
 * clients (only short-lived file URLs are), and a file already attached to
 * another listing is refused, so nobody can take over or delete someone
 * else's photo. Uploads that are never attached are removed by a daily cron.
 */
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "./_generated/server";
import { userMutation } from "./lib/functions";
import { fail } from "./lib/errors";

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ORPHAN_AFTER_MS = 24 * 60 * 60 * 1000;

/** Signed-in members only. The URL is single-use and expires after an hour. */
export const generateUploadUrl = userMutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => await ctx.storage.generateUploadUrl(),
});

/**
 * Checks an uploaded file before a listing points at it. `toolId` is the
 * listing being edited, which may already own the file.
 */
export async function validatePhoto(ctx: MutationCtx, storageId: Id<"_storage">, toolId?: Id<"tools">) {
  const file = await ctx.db.system.get(storageId);
  if (!file) fail("INVALID_INPUT", "That photo upload has expired. Please choose the photo again.");

  const owner = await ctx.db
    .query("tools")
    .withIndex("by_photo", (q) => q.eq("photoId", storageId))
    .first();
  if (owner && owner._id !== toolId) fail("INVALID_INPUT", "That photo can't be used. Please upload your own.");

  // A rejected file stays unattached; the daily cleanup deletes it. (Deleting it
  // here would be rolled back along with the rest of the failed mutation.)
  if (!file.contentType || !PHOTO_TYPES.includes(file.contentType) || file.size > MAX_PHOTO_BYTES) {
    fail("INVALID_INPUT", "Photos must be JPEG, PNG or WebP images under 5 MB.");
  }
}

/** Deletes a photo the listing no longer uses. */
export async function deletePhoto(ctx: MutationCtx, storageId: Id<"_storage"> | undefined) {
  if (storageId && (await ctx.db.system.get(storageId))) await ctx.storage.delete(storageId);
}

export async function photoUrl(ctx: QueryCtx, storageId: Id<"_storage"> | undefined) {
  return storageId ? await ctx.storage.getUrl(storageId) : null;
}

/** Daily: removes uploads older than a day that no listing points at. */
export const cleanupOrphans = internalMutation({
  args: {},
  returns: v.object({ deleted: v.number() }),
  handler: async (ctx) => {
    const cutoff = Date.now() - ORPHAN_AFTER_MS;
    const files = await ctx.db.system
      .query("_storage")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff))
      .order("desc")
      .take(500);
    let deleted = 0;
    for (const file of files) {
      const used = await ctx.db
        .query("tools")
        .withIndex("by_photo", (q) => q.eq("photoId", file._id))
        .first();
      if (!used) {
        await ctx.storage.delete(file._id);
        deleted++;
      }
    }
    return { deleted };
  },
});
