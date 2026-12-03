#!/bin/sh
# Prepares n8n for LendLoop. Runs once before n8n starts (see docker-compose.yml):
#   1. creates the three credentials from environment variables,
#   2. imports the workflows in ./workflows (overwriting by id),
#   3. publishes all three workflows (including the error workflow).
# Safe to re-run; that's also how rotated secrets get applied.
set -eu

for name in LENDLOOP_CONVEX_TO_N8N_SECRET LENDLOOP_N8N_TO_CONVEX_SECRET; do
  eval "value=\${$name:-}"
  if [ "${#value}" -lt 32 ]; then
    echo "bootstrap: $name must be at least 32 characters (try: openssl rand -hex 32)" >&2
    exit 1
  fi
done

workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT INT TERM

# n8n 3.x creates its data-encryption keys during the first `n8n start`, and
# CLI imports fail until they exist. On a fresh volume, start n8n once in the
# background, wait until it's ready, then stop it.
marker=/home/node/.n8n/.lendloop-initialised
if [ ! -f "$marker" ]; then
  echo "bootstrap: first run, initialising the n8n database (takes ~20s)"
  n8n start >"$workdir/first-start.log" 2>&1 &
  pid=$!
  attempts=0
  until wget -qO- http://localhost:5678/healthz/readiness >/dev/null 2>&1; do
    attempts=$((attempts + 1))
    if [ "$attempts" -gt 90 ] || ! kill -0 "$pid" 2>/dev/null; then
      echo "bootstrap: n8n failed to start for initialisation" >&2
      tail -n 40 "$workdir/first-start.log" >&2
      exit 1
    fi
    sleep 2
  done
  kill "$pid"
  wait "$pid" || true
  touch "$marker"
fi

# Written with node so values are JSON-escaped. The file is deleted on exit.
node -e '
  const e = process.env;
  const smtpAuth = Boolean(e.LENDLOOP_SMTP_USER);
  const credentials = [
    {
      id: "LendLoopVerify01",
      name: "LendLoop · Convex→n8n verification key",
      type: "crypto",
      data: { hmacSecret: e.LENDLOOP_CONVEX_TO_N8N_SECRET },
    },
    {
      id: "LendLoopSigning1",
      name: "LendLoop · n8n→Convex signing key",
      type: "crypto",
      data: { hmacSecret: e.LENDLOOP_N8N_TO_CONVEX_SECRET },
    },
    {
      id: "LendLoopSmtp0001",
      name: "LendLoop · SMTP (Mailpit)",
      type: "smtp",
      data: {
        host: e.LENDLOOP_SMTP_HOST,
        port: Number(e.LENDLOOP_SMTP_PORT),
        secure: e.LENDLOOP_SMTP_SECURE === "true",
        user: e.LENDLOOP_SMTP_USER || "",
        password: e.LENDLOOP_SMTP_PASSWORD || "",
        // Mailpit speaks plain SMTP; real providers negotiate STARTTLS.
        disableStartTls: !smtpAuth && e.LENDLOOP_SMTP_SECURE !== "true",
      },
    },
  ];
  require("fs").writeFileSync(process.argv[1], JSON.stringify(credentials), { mode: 0o600 });
' "$workdir/credentials.json"

n8n import:credentials --input="$workdir/credentials.json"
n8n import:workflow --separate --input=/lendloop/workflows
n8n publish:workflow --id=LendLoopNotify01
n8n publish:workflow --id=LendLoopRemind01
# Error workflows must be published in n8n 3.x, or failures are not routed to them.
n8n publish:workflow --id=LendLoopErrors01
echo "bootstrap: credentials imported, workflows imported and published"
