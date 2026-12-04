/**
 * Listing photos, kept in Convex file storage.
 *
 *   browser: resize + re-encode as WebP or JPEG (drops EXIF, including GPS location)
 *        ──POST──▶ one-time upload URL from `generateUploadUrl`
 *        ──storage id──▶ tools.create / tools.update, which validate it here
 *
 * A listing has up to five photos (listingPhotos, in order; the first is the
 * cover, also kept on the tool). A photo belongs to exactly one listing.
 * Storage ids are never sent to clients: they get file URLs, and an owner
 * editing a listing refers to its existing photos by listingPhotos row id. A
 * file already attached to another listing is refused, so nobody can take
 * over or delete someone else's photo. Uploads that are never attached are
 * removed by a daily cron.
 */
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "./_generated/server";
import { userMutation } from "./lib/functions";
import { fail } from "./lib/errors";
import { LIMITS } from "./lib/domain";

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

  const ownerId = await listingUsing(ctx, storageId);
  if (ownerId && ownerId !== toolId) fail("INVALID_INPUT", "That photo can't be used. Please upload your own.");

  // A rejected file stays unattached; the daily cleanup deletes it. (Deleting it
  // here would be rolled back along with the rest of the failed mutation.)
  if (!file.contentType || !PHOTO_TYPES.includes(file.contentType) || file.size > MAX_PHOTO_BYTES) {
    fail("INVALID_INPUT", "Photos must be JPEG, PNG or WebP images under 5 MB.");
  }
}

/** The listing a file is attached to, if any. Covers saved before listingPhotos existed are found through the tool. */
async function listingUsing(ctx: QueryCtx, storageId: Id<"_storage">): Promise<Id<"tools"> | null> {
  const row = await ctx.db
    .query("listingPhotos")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId))
    .first();
  if (row) return row.toolId;
  const tool = await ctx.db
    .query("tools")
    .withIndex("by_photo", (q) => q.eq("photoId", storageId))
    .first();
  return tool?._id ?? null;
}

/**
 * A listing's photos in order. `ref` is what the owner's edit form sends back
 * to keep a photo: the listingPhotos row id, or "cover" for a cover saved
 * before listingPhotos existed.
 */
export async function photosOf(ctx: QueryCtx, tool: Doc<"tools">) {
  const rows = await ctx.db
    .query("listingPhotos")
    .withIndex("by_tool_and_position", (q) => q.eq("toolId", tool._id))
    .collect();
  if (rows.length === 0) return tool.photoId ? [{ ref: "cover", storageId: tool.photoId }] : [];
  return rows.map((row) => ({ ref: row._id as string, storageId: row.storageId }));
}

/** The listing's photo URLs in order, plus the refs its owner needs to edit them. */
export async function photoUrlsOf(ctx: QueryCtx, tool: Doc<"tools">) {
  const photos = await photosOf(ctx, tool);
  const withUrls = await Promise.all(photos.map(async (p) => ({ ref: p.ref, url: await ctx.storage.getUrl(p.storageId) })));
  return withUrls.filter((p): p is { ref: string; url: string } => p.url !== null);
}

/**
 * Replaces a listing's photos with `items`, in order. Each item is either the
 * ref of one of its current photos or the storage id of a new upload. Files
 * the listing no longer uses are deleted, and the first photo becomes the cover.
 */
export async function setListingPhotos(ctx: MutationCtx, tool: Doc<"tools">, items: string[]) {
  if (items.length > LIMITS.maxPhotosPerListing) {
    fail("INVALID_INPUT", `A listing can have up to ${LIMITS.maxPhotosPerListing} photos.`);
  }
  const current = await photosOf(ctx, tool);
  const byRef = new Map(current.map((p) => [p.ref, p.storageId]));
  const next: Id<"_storage">[] = [];
  for (const item of items) {
    const existing = byRef.get(item);
    if (existing) {
      next.push(existing);
      continue;
    }
    const storageId = ctx.db.system.normalizeId("_storage", item);
    if (!storageId) fail("INVALID_INPUT", "One of the photos couldn't be found. Please choose it again.");
    await validatePhoto(ctx, storageId, tool._id);
    next.push(storageId);
  }
  if (new Set(next).size !== next.length) fail("INVALID_INPUT", "The same photo was added twice.");

  const rows = await ctx.db
    .query("listingPhotos")
    .withIndex("by_tool_and_position", (q) => q.eq("toolId", tool._id))
    .collect();
  for (const row of rows) await ctx.db.delete(row._id);
  for (const [position, storageId] of next.entries()) {
    await ctx.db.insert("listingPhotos", { toolId: tool._id, storageId, position });
  }
  await ctx.db.patch(tool._id, { photoId: next[0] });
  for (const old of current) {
    if (!next.includes(old.storageId)) await deletePhoto(ctx, old.storageId);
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
      if (!(await listingUsing(ctx, file._id))) {
        await ctx.storage.delete(file._id);
        deleted++;
      }
    }
    return { deleted };
  },
});
