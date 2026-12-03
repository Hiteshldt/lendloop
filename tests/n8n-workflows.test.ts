// @vitest-environment node
/**
 * Checks the exported n8n workflows themselves:
 *  - runs the real Code-node JavaScript from the JSON files against requests
 *    signed by Convex's signing module, so both sides provably agree on the
 *    signed bytes;
 *  - makes sure the exports contain no secrets and wire every Convex call
 *    through the signing step.
 */
import { createHmac } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { signatureHeaders, verifySignature } from "../convex/lib/signing";

type N8nNode = {
  name: string;
  type: string;
  parameters: Record<string, unknown>;
  credentials?: Record<string, { id: string; name: string }>;
  onError?: string;
};
type Workflow = { id: string; name: string; nodes: N8nNode[]; settings: Record<string, unknown> };

const dir = join(__dirname, "../n8n/workflows");
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
const workflows: Workflow[] = files.map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
const byId = (id: string) => workflows.find((w) => w.id === id)!;
const node = (workflow: Workflow, name: string) => workflow.nodes.find((n) => n.name === name)!;

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const nodeRequire = createRequire(import.meta.url);

/** Runs a Code node's source the way n8n does, with a small stand-in for its globals. */
async function runCode(
  workflow: Workflow,
  name: string,
  input: { json: Record<string, unknown>; binary?: Record<string, unknown> },
  rawBody?: string,
) {
  const source = node(workflow, name).parameters.jsCode as string;
  const $input = { first: () => input, all: () => [input] };
  const helpers = { getBinaryDataBuffer: async () => Buffer.from(rawBody ?? "", "utf8") };
  const fn = new AsyncFunction("$input", "require", "$execution", source);
  return (await fn.call({ helpers }, $input, nodeRequire, { id: "7" })) as { json: Record<string, unknown> }[];
}

/** What n8n's Crypto node (action "hmac", SHA256, hex) does with its credential. */
const cryptoNodeHmac = (secret: string, value: string) => createHmac("sha256", secret).update(value).digest("hex");

const SECRET = "k".repeat(64);

async function verifyInN8n(workflow: Workflow, rawBody: string, headers: Record<string, string>, secret = SECRET) {
  const read = await runCode(
    workflow,
    workflow.id === "LendLoopNotify01" ? "Read signed request" : "Read admin request",
    { json: { headers }, binary: { data: { mimeType: "application/json" } } },
    rawBody,
  );
  const withExpected = { ...read[0].json, expectedSignature: cryptoNodeHmac(secret, read[0].json.signingInput as string) };
  const check = await runCode(
    workflow,
    workflow.id === "LendLoopNotify01" ? "Check signature" : "Check admin signature",
    { json: withExpected },
  );
  return check[0].json;
}

describe("n8n verifies what Convex signs", () => {
  const notify = byId("LendLoopNotify01");
  const event = { purpose: "loan.event", eventId: "evt1", type: "loan.requested" };

  it("accepts a request signed by Convex", async () => {
    const body = JSON.stringify(event);
    const result = await verifyInN8n(notify, body, await signatureHeaders(SECRET, body));
    expect(result).toEqual({ valid: true, body: event });
  });

  it("rejects tampering, the wrong secret, stale timestamps and the wrong purpose", async () => {
    const body = JSON.stringify(event);
    const headers = await signatureHeaders(SECRET, body);
    expect(await verifyInN8n(notify, body.replace("evt1", "evt2"), headers)).toMatchObject({ valid: false, status: 401 });
    expect(await verifyInN8n(notify, body, headers, "x".repeat(64))).toMatchObject({ valid: false, status: 401 });
    const stale = await signatureHeaders(SECRET, body, Date.now() - 10 * 60_000);
    expect(await verifyInN8n(notify, body, stale)).toMatchObject({ valid: false, status: 401 });
    expect(await verifyInN8n(notify, body, {})).toMatchObject({ valid: false, status: 401 });

    const reminders = byId("LendLoopRemind01");
    expect(await verifyInN8n(reminders, body, headers)).toMatchObject({ valid: false, status: 400, error: "wrong_purpose" });
  });
});

describe("Convex verifies what n8n signs", () => {
  it("accepts claim requests built and signed by the workflow", async () => {
    const notify = byId("LendLoopNotify01");
    const [built] = await runCode(notify, "Build claim request", { json: { deliveryKey: "evt1" } });
    const request = built.json.request as { body: string; timestamp: string; signingInput: string };
    const signature = cryptoNodeHmac(SECRET, request.signingInput);
    expect(
      await verifySignature({
        rawBody: request.body,
        timestamp: request.timestamp,
        signature: `v1=${signature}`,
        secrets: [SECRET],
      }),
    ).toEqual({ ok: true });
    expect(JSON.parse(request.body)).toEqual({ purpose: "delivery.claim", key: "evt1", kind: "loan_notification" });
  });
});

describe("exported workflow files", () => {
  it("contain no secrets, only credential references", () => {
    for (const file of files) {
      const text = readFileSync(join(dir, file), "utf8");
      expect(text).not.toMatch(/[0-9a-f]{40,}/i);
      expect(text).not.toMatch(/hmacSecret|password"\s*:\s*"[^"]+"/);
    }
    const credentialIds = new Set(
      workflows.flatMap((w) => w.nodes.flatMap((n) => Object.values(n.credentials ?? {}).map((c) => c.id))),
    );
    expect([...credentialIds].sort()).toEqual(["LendLoopSigning1", "LendLoopSmtp0001", "LendLoopVerify01"]);
  });

  it("send every Convex request as the exact signed bytes, with signature headers", () => {
    const httpNodes = workflows.flatMap((w) => w.nodes.filter((n) => n.type === "n8n-nodes-base.httpRequest"));
    expect(httpNodes.length).toBeGreaterThanOrEqual(7);
    for (const http of httpNodes) {
      expect(http.parameters).toMatchObject({ contentType: "raw", body: "={{ $json.request.body }}" });
      const headers = (http.parameters.headerParameters as { parameters: { name: string }[] }).parameters.map((h) => h.name);
      expect(headers).toEqual(["x-lendloop-timestamp", "x-lendloop-signature"]);
    }
  });

  it("route failures to the error workflow and keep email failures observable", () => {
    expect(byId("LendLoopNotify01").settings.errorWorkflow).toBe("LendLoopErrors01");
    expect(byId("LendLoopRemind01").settings.errorWorkflow).toBe("LendLoopErrors01");
    const emailNodes = workflows.flatMap((w) => w.nodes.filter((n) => n.type === "n8n-nodes-base.emailSend"));
    expect(emailNodes.every((n) => n.onError === "continueErrorOutput")).toBe(true);
  });

  it("verify webhook signatures over the raw body", () => {
    const hooks = workflows.flatMap((w) => w.nodes.filter((n) => n.type === "n8n-nodes-base.webhook"));
    expect(hooks).toHaveLength(2);
    for (const hook of hooks) {
      expect(hook.parameters).toMatchObject({ httpMethod: "POST", responseMode: "responseNode", options: { rawBody: true } });
    }
  });
});
