/**
 * HTTP endpoints called by n8n. Every route:
 *   1. rejects bodies over 16 KB,
 *   2. verifies the HMAC signature over the raw body before parsing it,
 *   3. checks the body's `purpose` matches the route (no cross-endpoint replay),
 *   4. validates the fields it needs and ignores everything else,
 *   5. delegates to an idempotent internal mutation.
 *
 * Error responses are deliberately vague ("invalid_signature"), so a caller
 * without the secret learns nothing useful from them.
 */
import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction, type ActionCtx } from "./_generated/server";
import { n8nToConvexSecrets } from "./lib/config";
import { SIGNATURE_HEADER, TIMESTAMP_HEADER, verifySignature } from "./lib/signing";
import type { DeliveryKind } from "./lib/validators";

const MAX_BODY_BYTES = 16 * 1024;

type Body = Record<string, unknown>;

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function text(body: Body, field: string, maxLength: number): string | undefined {
  const value = body[field];
  return typeof value === "string" && value.length > 0 && value.length <= maxLength ? value : undefined;
}

function oneOf<T extends string>(body: Body, field: string, allowed: readonly T[]): T | undefined {
  const value = body[field];
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

function signedRoute<T>(
  purpose: string,
  parse: (body: Body) => T | null,
  handle: (ctx: ActionCtx, input: T) => Promise<Response>,
) {
  return httpAction(async (ctx, request) => {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
      return json(413, { error: "payload_too_large" });
    }
    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) return json(413, { error: "payload_too_large" });

    const verification = await verifySignature({
      rawBody,
      timestamp: request.headers.get(TIMESTAMP_HEADER),
      signature: request.headers.get(SIGNATURE_HEADER),
      secrets: n8nToConvexSecrets(),
    });
    if (!verification.ok) {
      if (verification.reason === "not_configured") {
        console.error("N8N_TO_CONVEX_SECRET is not set (or shorter than 32 characters)");
        return json(503, { error: "not_configured" });
      }
      console.warn(`Rejected request for "${purpose}": ${verification.reason}`);
      return json(401, { error: "invalid_signature" });
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return json(400, { error: "invalid_json" });
    }
    if (typeof body !== "object" || body === null || (body as Body).purpose !== purpose) {
      return json(400, { error: "wrong_purpose" });
    }
    const input = parse(body as Body);
    if (input === null) return json(400, { error: "invalid_request" });
    return await handle(ctx, input);
  });
}

const http = httpRouter();

/** Reminders workflow, step 1: start a run and fetch loans that need a reminder today. */
http.route({
  path: "/automation/overdue-loans",
  method: "POST",
  handler: signedRoute(
    "overdue.fetch",
    (body) => {
      const runId = text(body, "runId", 64);
      const trigger = oneOf(body, "trigger", ["schedule", "manual", "admin"] as const);
      return runId && trigger ? { runId, trigger } : null;
    },
    async (ctx, input) => json(200, await ctx.runMutation(internal.automationRuns.startReminderRun, input)),
  ),
});

/** Both workflows: claim an idempotency key before sending a message. */
http.route({
  path: "/automation/deliveries/claim",
  method: "POST",
  handler: signedRoute(
    "delivery.claim",
    (body) => {
      const key = text(body, "key", 128);
      const kind = oneOf<DeliveryKind>(body, "kind", ["loan_notification", "overdue_reminder"]);
      return key && kind ? { key, kind, runId: text(body, "runId", 64) } : null;
    },
    async (ctx, input) => json(200, await ctx.runMutation(internal.deliveries.claim, input)),
  ),
});

/** Both workflows: record whether the message was sent. */
http.route({
  path: "/automation/deliveries/result",
  method: "POST",
  handler: signedRoute(
    "delivery.result",
    (body) => {
      const key = text(body, "key", 128);
      const status = oneOf(body, "status", ["sent", "failed"] as const);
      const channel = text(body, "channel", 40);
      if (!key || !status || !channel) return null;
      return {
        key,
        status,
        channel,
        recipient: oneOf(body, "recipient", ["lender", "borrower"] as const),
        error: typeof body.error === "string" ? body.error.slice(0, 1000) : undefined,
        runId: text(body, "runId", 64),
      };
    },
    async (ctx, input) => {
      const result = await ctx.runMutation(internal.deliveries.recordResult, input);
      return json(result.reason === "not_claimed" ? 409 : 200, result);
    },
  ),
});

/** Reminders workflow, last step: close the run so its outcome is visible to admins. */
http.route({
  path: "/automation/runs/finish",
  method: "POST",
  handler: signedRoute(
    "run.finish",
    (body) => {
      const runId = text(body, "runId", 64);
      return runId ? { runId } : null;
    },
    async (ctx, input) => {
      const summary = await ctx.runMutation(internal.automationRuns.finishRun, input);
      return summary ? json(200, summary) : json(404, { error: "unknown_run" });
    },
  ),
});

/** Error workflow: any failed LendLoop execution is reported here. */
http.route({
  path: "/automation/workflow-errors",
  method: "POST",
  handler: signedRoute(
    "workflow.error",
    (body) => {
      const executionId = text(body, "executionId", 64);
      const workflowName = text(body, "workflowName", 200);
      if (!executionId || !workflowName) return null;
      return {
        executionId,
        workflowName,
        workflowId: text(body, "workflowId", 64),
        failedNode: text(body, "failedNode", 200),
        message: typeof body.message === "string" ? body.message.slice(0, 2000) : "No error message",
      };
    },
    async (ctx, input) => {
      await ctx.runMutation(internal.automationRuns.recordWorkflowError, input);
      return json(200, { recorded: true });
    },
  ),
});

export default http;
