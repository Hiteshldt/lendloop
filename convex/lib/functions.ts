/**
 * Function builders with authorization built in. Using `userQuery` instead of
 * `query` means the handler can't run without a signed-in, provisioned user,
 * and `ctx.viewer` is always the identity from the verified token.
 */
import { customCtx, customMutation, customQuery } from "convex-helpers/server/customFunctions";
import { mutation, query } from "../_generated/server";
import { requireAdmin, requireViewer } from "./auth";

export const userQuery = customQuery(
  query,
  customCtx(async (ctx) => ({ viewer: await requireViewer(ctx) })),
);

export const userMutation = customMutation(
  mutation,
  customCtx(async (ctx) => ({ viewer: await requireViewer(ctx) })),
);

export const adminQuery = customQuery(
  query,
  customCtx(async (ctx) => {
    const viewer = await requireViewer(ctx);
    requireAdmin(viewer);
    return { viewer };
  }),
);

export const adminMutation = customMutation(
  mutation,
  customCtx(async (ctx) => {
    const viewer = await requireViewer(ctx);
    requireAdmin(viewer);
    return { viewer };
  }),
);
