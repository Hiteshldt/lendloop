/**
 * Pickup areas: listings say roughly where a tool is, never where someone
 * lives. The server rounds every point it's given, whatever the client sends.
 */
import { afterEach, describe, expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { createUser, expectAppError, setup, teardown } from "./helpers";

afterEach(teardown);

const listing = {
  name: "Folding ladder",
  category: "household" as const,
  condition: "good" as const,
  description: "Aluminum step ladder, about 6 feet.",
};
// A precise point, as a modified client could send it.
const precise = { area: "  Sellwood ", lat: 45.465123, lng: -122.652987 };

describe("pickup areas", () => {
  it("stores only a point rounded to about a kilometer", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const toolId = await owner.as.mutation(api.tools.create, { ...listing, location: precise });

    const stored = await t.run((ctx) => ctx.db.get(toolId));
    expect(stored?.location).toEqual({ area: "Sellwood", lat: 45.47, lng: -122.65 });
  });

  it("rounds on update too, and keeps the area when an update leaves it out", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const toolId = await owner.as.mutation(api.tools.create, { ...listing, location: precise });

    await owner.as.mutation(api.tools.update, { toolId, ...listing, name: "Step ladder" });
    expect((await t.run((ctx) => ctx.db.get(toolId)))?.location?.area).toBe("Sellwood");

    await owner.as.mutation(api.tools.update, { toolId, ...listing, location: { area: "Brooklyn", lat: 45.4931, lng: -122.6489 } });
    expect((await t.run((ctx) => ctx.db.get(toolId)))?.location).toEqual({ area: "Brooklyn", lat: 45.49, lng: -122.65 });
  });

  it("refuses an empty neighborhood name or a point off the map", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, location: { ...precise, area: " " } }), "INVALID_INPUT");
    await expectAppError(owner.as.mutation(api.tools.create, { ...listing, location: { ...precise, lat: 123 } }), "INVALID_INPUT");
  });

  it("shows members the area, and keeps it off the public page", async () => {
    const t = setup();
    const owner = await createUser(t, "owner");
    const member = await createUser(t, "member");
    const toolId = await owner.as.mutation(api.tools.create, { ...listing, location: precise });

    const [card] = await member.as.query(api.tools.browse, {});
    expect(card.area).toBe("Sellwood");
    expect(card).not.toHaveProperty("location");
    expect((await member.as.query(api.tools.get, { toolId }))?.location).toEqual({ area: "Sellwood", lat: 45.47, lng: -122.65 });

    const [publicTool] = await t.query(api.tools.listPublic, {});
    expect(Object.keys(publicTool).sort()).toEqual(["category", "name"]);
  });
});
