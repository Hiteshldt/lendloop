/**
 * Listing photos: only real image uploads can be attached, a photo belongs to
 * one listing, replaced photos are deleted, and the public query never
 * exposes them.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { createUser, expectAppError, setup, teardown, type TestConvex } from "./helpers";

afterEach(teardown);

const listing = {
  name: "Camping tent",
  category: "camping" as const,
  condition: "good" as const,
  description: "Four-person dome tent with stakes and a footprint.",
};

const upload = (t: TestConvex, type = "image/jpeg", bytes = 2048) =>
  t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array(bytes)], { type })));

const fileExists = (t: TestConvex, id: Id<"_storage">) => t.run(async (ctx) => (await ctx.db.system.get(id)) !== null);

describe("listing photos", () => {
  it("attaches an uploaded image and shows its URL to members only", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const photoId = await upload(t);
    await owner.as.mutation(api.tools.create, { ...listing, photoId });

    const [tool] = await owner.as.query(api.tools.browse, {});
    expect(tool.photoUrl).toEqual(expect.any(String));

    const publicTools = await t.query(api.tools.listPublic, {});
    expect(publicTools).toEqual([{ name: "Camping tent", category: "camping" }]);
  });

  it("refuses files that aren't images or are too large", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const html = await upload(t, "text/html");
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, photoId: html }), "INVALID_INPUT");
    const huge = await upload(t, "image/jpeg", 6 * 1024 * 1024);
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, photoId: huge }), "INVALID_INPUT");
    expect(await owner.as.query(api.tools.browse, {})).toEqual([]);
  });

  it("won't let a member attach, and then delete, someone else's photo", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const other = await createUser(t, "other");
    const photoId = await upload(t);
    await owner.as.mutation(api.tools.create, { ...listing, photoId });

    await expectAppError(other.as.mutation(api.tools.create, { ...listing, photoId }), "INVALID_INPUT");
    expect(await fileExists(t, photoId)).toBe(true);
  });

  it("deletes the old file when a photo is replaced or removed", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const first = await upload(t);
    const toolId = await owner.as.mutation(api.tools.create, { ...listing, photoId: first });

    const second = await upload(t, "image/webp");
    await owner.as.mutation(api.tools.update, { toolId, ...listing, photoId: second });
    expect(await fileExists(t, first)).toBe(false);

    // Saving without a photo field keeps the current one.
    await owner.as.mutation(api.tools.update, { toolId, ...listing, name: "Dome tent" });
    expect(await fileExists(t, second)).toBe(true);

    await owner.as.mutation(api.tools.update, { toolId, ...listing, photoId: null });
    expect(await fileExists(t, second)).toBe(false);
    const tool = await owner.as.query(api.tools.get, { toolId });
    expect(tool?.photoUrl).toBeNull();
  });

  it("requires a session to upload", async () => {
    const t = setup();
    await expectAppError(t.mutation(api.photos.generateUploadUrl, {}), "UNAUTHENTICATED");
  });

  it("cleans up uploads that were never attached", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const orphan = await upload(t);
    const used = await upload(t);
    await owner.as.mutation(api.tools.create, { ...listing, photoId: used });

    vi.setSystemTime(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const { deleted } = await t.mutation(internal.photos.cleanupOrphans, {});
    expect(deleted).toBe(1);
    expect(await fileExists(t, orphan)).toBe(false);
    expect(await fileExists(t, used)).toBe(true);
  });
});
