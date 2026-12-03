/**
 * Deployment configuration read from Convex environment variables
 * (`npx convex env set NAME value`). Secrets never live in code or in the
 * exported n8n workflows.
 *
 * Two separate secrets, one per direction, so a leak on one side can't be used
 * to forge requests in the other direction.
 */

export function appUrl(): string {
  return (process.env.LENDLOOP_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

/** Secret Convex uses to sign requests it sends to n8n. */
export function convexToN8nSecret(): string | undefined {
  return process.env.CONVEX_TO_N8N_SECRET || undefined;
}

/** Secrets Convex accepts on requests from n8n: current, plus previous during rotation. */
export function n8nToConvexSecrets(): string[] {
  return [process.env.N8N_TO_CONVEX_SECRET, process.env.N8N_TO_CONVEX_SECRET_PREVIOUS].filter(
    (s): s is string => typeof s === "string" && s.length > 0,
  );
}

export function loanEventsWebhookUrl(): string | undefined {
  return process.env.N8N_LOAN_EVENTS_WEBHOOK_URL || undefined;
}

export function remindersWebhookUrl(): string | undefined {
  return process.env.N8N_REMINDERS_WEBHOOK_URL || undefined;
}
