import { describe, expect, it } from "vitest";
import { computeSignature, signatureHeaders, verifySignature } from "../convex/lib/signing";

const SECRET = "s".repeat(64);
const NOW = Date.UTC(2026, 5, 15, 10, 0, 0);
const BODY = JSON.stringify({ purpose: "delivery.claim", key: "abc", kind: "loan_notification" });

async function verify(overrides: Partial<Parameters<typeof verifySignature>[0]> = {}) {
  const headers = await signatureHeaders(SECRET, BODY, NOW);
  return verifySignature({
    rawBody: BODY,
    timestamp: headers["x-lendloop-timestamp"],
    signature: headers["x-lendloop-signature"],
    secrets: [SECRET],
    nowMs: NOW,
    ...overrides,
  });
}

describe("HMAC request signing", () => {
  it("accepts a request signed with the shared secret", async () => {
    expect(await verify()).toEqual({ ok: true });
  });

  it("signs `${timestamp}.${rawBody}` as lowercase hex, matching n8n's Crypto node", async () => {
    const { createHmac } = await import("node:crypto");
    const expected = createHmac("sha256", SECRET).update(`1781517600.${BODY}`).digest("hex");
    expect(await computeSignature(SECRET, "1781517600", BODY)).toBe(`v1=${expected}`);
  });

  it("rejects a body changed after signing, even by whitespace", async () => {
    expect(await verify({ rawBody: BODY.replace(":", ": ") })).toEqual({ ok: false, reason: "bad_signature" });
  });

  it("rejects a signature made with a different secret", async () => {
    const headers = await signatureHeaders("x".repeat(64), BODY, NOW);
    expect(await verify({ signature: headers["x-lendloop-signature"] })).toEqual({ ok: false, reason: "bad_signature" });
  });

  it("rejects timestamps outside the five-minute window, in either direction", async () => {
    expect(await verify({ nowMs: NOW + 6 * 60_000 })).toEqual({ ok: false, reason: "expired" });
    expect(await verify({ nowMs: NOW - 6 * 60_000 })).toEqual({ ok: false, reason: "expired" });
    expect(await verify({ nowMs: NOW + 4 * 60_000 })).toEqual({ ok: true });
  });

  it("rejects missing or malformed headers", async () => {
    expect(await verify({ signature: null })).toEqual({ ok: false, reason: "missing_headers" });
    expect(await verify({ timestamp: null })).toEqual({ ok: false, reason: "missing_headers" });
    expect(await verify({ signature: "sha256=abc" })).toEqual({ ok: false, reason: "malformed" });
    expect(await verify({ timestamp: "yesterday" })).toEqual({ ok: false, reason: "malformed" });
  });

  it("accepts the previous secret during a rotation", async () => {
    const oldSecret = "o".repeat(64);
    const headers = await signatureHeaders(oldSecret, BODY, NOW);
    expect(
      await verify({ signature: headers["x-lendloop-signature"], secrets: ["n".repeat(64), oldSecret] }),
    ).toEqual({ ok: true });
  });

  it("refuses to verify anything when no secret (or only a weak one) is configured", async () => {
    expect(await verify({ secrets: [] })).toEqual({ ok: false, reason: "not_configured" });
    expect(await verify({ secrets: ["short"] })).toEqual({ ok: false, reason: "not_configured" });
  });
});
