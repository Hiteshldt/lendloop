/**
 * HMAC-SHA256 request signing shared by every Convex <-> n8n call.
 *
 *   signed bytes = UTF-8( `${timestamp}.${rawBody}` )
 *   headers      = X-LendLoop-Timestamp: <unix seconds>
 *                  X-LendLoop-Signature: v1=<lowercase hex HMAC>
 *
 * The signature covers the exact body bytes that travel over the wire. The
 * sender serialises JSON once and sends that string; the receiver verifies the
 * raw text before parsing it. Nobody re-serialises JSON and hopes it matches.
 *
 * Every body carries a `purpose` field ("loan.event", "delivery.claim", ...).
 * Receivers reject any other purpose, so a valid signature for one endpoint
 * can't be replayed against another. The timestamp limits replays to a
 * five-minute window, and state-changing endpoints are idempotent on a stable
 * key, so a replay inside the window is a no-op.
 *
 * Uses Web Crypto only, so it runs in the Convex runtime, in HTTP actions and
 * in Vitest. `crypto.subtle.verify` compares MACs in constant time.
 */

export const SIGNATURE_HEADER = "x-lendloop-signature";
export const TIMESTAMP_HEADER = "x-lendloop-timestamp";
export const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;
export const MIN_SECRET_LENGTH = 32;

const encoder = new TextEncoder();

function signedBytes(timestamp: string, rawBody: string): Uint8Array<ArrayBuffer> {
  return encoder.encode(`${timestamp}.${rawBody}`);
}

async function hmacKey(secret: string, usage: "sign" | "verify"): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage],
  );
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export async function computeSignature(secret: string, timestamp: string, rawBody: string): Promise<string> {
  const key = await hmacKey(secret, "sign");
  const mac = await crypto.subtle.sign("HMAC", key, signedBytes(timestamp, rawBody));
  return `v1=${toHex(mac)}`;
}

/** Headers to attach to an outgoing request whose body is exactly `rawBody`. */
export async function signatureHeaders(
  secret: string,
  rawBody: string,
  nowMs: number = Date.now(),
): Promise<Record<string, string>> {
  const timestamp = Math.floor(nowMs / 1000).toString();
  return {
    [TIMESTAMP_HEADER]: timestamp,
    [SIGNATURE_HEADER]: await computeSignature(secret, timestamp, rawBody),
  };
}

export type VerificationFailure =
  | "not_configured"
  | "missing_headers"
  | "malformed"
  | "expired"
  | "bad_signature";

export type VerificationResult = { ok: true } | { ok: false; reason: VerificationFailure };

/**
 * Verifies a signed request. `secrets` holds the current secret and, during a
 * rotation, the previous one; a signature from either is accepted.
 */
export async function verifySignature(input: {
  rawBody: string;
  timestamp: string | null;
  signature: string | null;
  secrets: string[];
  nowMs?: number;
}): Promise<VerificationResult> {
  const secrets = input.secrets.filter((s) => s.length >= MIN_SECRET_LENGTH);
  if (secrets.length === 0) return { ok: false, reason: "not_configured" };
  if (!input.timestamp || !input.signature) return { ok: false, reason: "missing_headers" };
  if (!/^\d{1,12}$/.test(input.timestamp)) return { ok: false, reason: "malformed" };

  const nowSeconds = Math.floor((input.nowMs ?? Date.now()) / 1000);
  if (Math.abs(nowSeconds - Number(input.timestamp)) > SIGNATURE_TOLERANCE_SECONDS) {
    return { ok: false, reason: "expired" };
  }

  const match = /^v1=([0-9a-f]{64})$/.exec(input.signature.trim());
  if (!match) return { ok: false, reason: "malformed" };

  const mac = fromHex(match[1]);
  const message = signedBytes(input.timestamp, input.rawBody);
  for (const secret of secrets) {
    const key = await hmacKey(secret, "verify");
    if (await crypto.subtle.verify("HMAC", key, mac, message)) return { ok: true };
  }
  return { ok: false, reason: "bad_signature" };
}
