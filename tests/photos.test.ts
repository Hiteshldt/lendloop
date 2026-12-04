/**
 * Listing photos: only real image uploads can be attached, a photo belongs to
 * one listing, a listing keeps up to five in order, photos it stops using are
 * deleted, and the public query never exposes them.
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
    await owner.as.mutation(api.tools.create, { ...listing, photos: [photoId] });

    const [tool] = await owner.as.query(api.tools.browse, {});
    expect(tool.photoUrl).toEqual(expect.any(String));

    const publicTools = await t.query(api.tools.listPublic, {});
    expect(publicTools).toEqual([{ name: "Camping tent", category: "camping" }]);
  });

  it("refuses files that aren't images or are too large", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const html = await upload(t, "text/html");
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, photos: [html] }), "INVALID_INPUT");
    const huge = await upload(t, "image/jpeg", 6 * 1024 * 1024);
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, photos: [huge] }), "INVALID_INPUT");
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, photos: ["not-a-file"] }), "INVALID_INPUT");
    expect(await owner.as.query(api.tools.browse, {})).toEqual([]);
  });

  it("won't let a member attach, and then delete, someone else's photo", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const other = await createUser(t, "other");
    const photoId = await upload(t);
    await owner.as.mutation(api.tools.create, { ...listing, photos: [photoId] });

    await expectAppError(other.as.mutation(api.tools.create, { ...listing, photos: [photoId] }), "INVALID_INPUT");
    expect(await fileExists(t, photoId)).toBe(true);
  });

  it("keeps up to five photos in order, cover first", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const ids = await Promise.all([1, 2, 3, 4, 5, 6].map(() => upload(t)));

    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, photos: ids }), "INVALID_INPUT");
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, photos: [ids[0], ids[0]] }), "INVALID_INPUT");

    const toolId = await owner.as.mutation(api.tools.create, { ...listing, photos: ids.slice(0, 3) });
    const tool = await owner.as.query(api.tools.get, { toolId });
    expect(tool?.photos).toHaveLength(3);
    expect(tool?.photoUrl).toBe(tool?.photos[0].url);
    expect(tool?.photos.every((photo) => typeof photo.ref === "string")).toBe(true);

    // Other members see the photos but not the refs used to edit them.
    const member = await createUser(t, "member");
    const seen = await member.as.query(api.tools.get, { toolId });
    expect(seen?.photos.map((photo) => photo.ref)).toEqual([null, null, null]);
  });

  it("reorders, keeps and removes photos by ref, deleting files that are dropped", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const [a, b, c] = await Promise.all([upload(t), upload(t), upload(t, "image/webp")]);
    const toolId = await owner.as.mutation(api.tools.create, { ...listing, photos: [a, b] });
    const before = (await owner.as.query(api.tools.get, { toolId }))!.photos;
    const [refA, refB] = before.map((photo) => photo.ref!);

    // B becomes the cover, A is dropped, C is added.
    await owner.as.mutation(api.tools.update, { toolId, ...listing, photos: [refB, c] });
    const after = (await owner.as.query(api.tools.get, { toolId }))!.photos;
    expect(after).toHaveLength(2);
    expect(after[0].url).toBe(before[1].url);
    expect(await fileExists(t, a)).toBe(false);
    expect(await fileExists(t, b)).toBe(true);

    // A dropped ref can't be brought back.
    await expectAppError(owner.as.mutation(api.tools.update, { toolId, ...listing, photos: [refA] }), "INVALID_INPUT");

    // Saving without a photo field keeps them all.
    await owner.as.mutation(api.tools.update, { toolId, ...listing, name: "Dome tent" });
    expect((await owner.as.query(api.tools.get, { toolId }))!.photos).toHaveLength(2);

    // An empty list removes them all.
    await owner.as.mutation(api.tools.update, { toolId, ...listing, photos: [] });
    expect(await fileExists(t, b)).toBe(false);
    expect(await fileExists(t, c)).toBe(false);
    const tool = await owner.as.query(api.tools.get, { toolId });
    expect(tool?.photoUrl).toBeNull();
    expect(tool?.photos).toEqual([]);
  });

  it("still edits a cover saved before listings had several photos", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const old = await upload(t);
    const toolId = await t.run((ctx) =>
      ctx.db.insert("tools", { ...listing, ownerId: owner.id, photoId: old, status: "listed", updatedAt: Date.now() }),
    );
    const [cover] = (await owner.as.query(api.tools.get, { toolId }))!.photos;
    expect(cover.ref).toBe("cover");

    const added = await upload(t);
    await owner.as.mutation(api.tools.update, { toolId, ...listing, photos: ["cover", added] });
    expect((await owner.as.query(api.tools.get, { toolId }))!.photos).toHaveLength(2);
    expect(await fileExists(t, old)).toBe(true);
  });

  it("requires a session to upload", async () => {
    const t = setup();
    await expectAppError(t.mutation(api.photos.generateUploadUrl, {}), "UNAUTHENTICATED");
  });

  it("cleans up uploads that were never attached", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const orphan = await upload(t);
    const [cover, second] = await Promise.all([upload(t), upload(t)]);
    await owner.as.mutation(api.tools.create, { ...listing, photos: [cover, second] });

    vi.setSystemTime(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const { deleted } = await t.mutation(internal.photos.cleanupOrphans, {});
    expect(deleted).toBe(1);
    expect(await fileExists(t, orphan)).toBe(false);
    expect(await fileExists(t, cover)).toBe(true);
    expect(await fileExists(t, second)).toBe(true);
  });
});
