import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { ActivityAudience, ActivityKind } from "./validators";

export async function logActivity(
  ctx: Pick<MutationCtx, "db">,
  entry: {
    kind: ActivityKind;
    audience: ActivityAudience;
    loanId?: Id<"loans">;
    toolId?: Id<"tools">;
    subjectUserId?: Id<"users">;
    actorId?: Id<"users">;
    detail?: string;
  },
): Promise<void> {
  await ctx.db.insert("activity", entry);
}
