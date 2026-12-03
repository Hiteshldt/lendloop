import { convexTest } from "convex-test";
import { vi } from "vitest";
import schema from "../convex/schema";
import type { Id } from "../convex/_generated/dataModel";
import type { ToolCategory } from "../convex/lib/validators";
import { signatureHeaders } from "../convex/lib/signing";

// Every Convex module, minus files with more than one dot (*.d.ts, auth.config.ts),
// which Convex doesn't treat as function modules either.
export const modules = Object.fromEntries(
  Object.entries(import.meta.glob("../convex/**/*.*s")).filter(
    ([path]) => path.split("/").pop()!.split(".").length === 2,
  ),
);

/** Fixed "now" so date rules are deterministic: today is 2026-06-15 (UTC). */
export const TODAY = "2026-06-15";
export const NOW = new Date(`${TODAY}T10:00:00Z`);

export const SECRETS = {
  convexToN8n: "c".repeat(64),
  n8nToConvex: "n".repeat(64),
};

export function setup() {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv("CONVEX_TO_N8N_SECRET", SECRETS.convexToN8n);
  vi.stubEnv("N8N_TO_CONVEX_SECRET", SECRETS.n8nToConvex);
  vi.stubEnv("N8N_LOAN_EVENTS_WEBHOOK_URL", "https://n8n.test/webhook/lendloop/loan-events");
  vi.stubEnv("LENDLOOP_APP_URL", "https://lendloop.test");
  return convexTest(schema, modules);
}

export function teardown() {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
}

export type TestConvex = ReturnType<typeof setup>;

export async function createUser(
  t: TestConvex,
  key: string,
  options: { role?: "user" | "admin"; name?: string } = {},
) {
  const tokenIdentifier = `test|${key}`;
  const id = await t.run((ctx) =>
    ctx.db.insert("users", {
      tokenIdentifier,
      name: options.name ?? `${key[0].toUpperCase()}${key.slice(1)} Tester`,
      email: `${key}@example.com`,
      role: options.role ?? "user",
      isTrustedLender: false,
    }),
  );
  return { id, as: t.withIdentity({ tokenIdentifier, subject: key, issuer: "test" }) };
}

export async function createTool(
  t: TestConvex,
  ownerId: Id<"users">,
  overrides: { name?: string; category?: ToolCategory } = {},
) {
  return await t.run((ctx) =>
    ctx.db.insert("tools", {
      ownerId,
      name: overrides.name ?? "Cordless drill",
      category: overrides.category ?? "power_tools",
      condition: "good",
      description: "18V drill with two batteries and a charger.",
      status: "listed",
      updatedAt: Date.now(),
    }),
  );
}

/** Inserts a loan directly, bypassing request validation (e.g. for loans in the past). */
export async function insertLoan(
  t: TestConvex,
  loan: {
    toolId: Id<"tools">;
    lenderId: Id<"users">;
    borrowerId: Id<"users">;
    startDate: string;
    endDate: string;
    status: "pending" | "approved" | "returned" | "declined" | "cancelled";
  },
) {
  return await t.run((ctx) => ctx.db.insert("loans", { ...loan, updatedAt: Date.now() }));
}

/** Calls a Convex HTTP endpoint the way n8n does: exact body bytes, signed. */
export async function signedFetch(
  t: TestConvex,
  path: string,
  payload: unknown,
  options: { secret?: string; nowMs?: number } = {},
) {
  const body = JSON.stringify(payload);
  const headers = await signatureHeaders(options.secret ?? SECRETS.n8nToConvex, body, options.nowMs);
  return await t.fetch(path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body });
}

export async function expectAppError(promise: Promise<unknown>, code: string) {
  try {
    await promise;
  } catch (error) {
    const data = (error as { data?: { code?: string } }).data;
    if (data?.code === code) return;
    throw new Error(`Expected ConvexError ${code}, got: ${String((error as Error).message ?? error)}`);
  }
  throw new Error(`Expected ConvexError ${code}, but the call succeeded`);
}
