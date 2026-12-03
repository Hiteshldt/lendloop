#!/bin/sh
# Generates the two HMAC secrets that connect Convex and n8n, stores them in
# Convex (npx convex env set) and in n8n/.env, and never prints them.
#
#   npm run secrets
#
# Re-running rotates both secrets. Restart n8n afterwards:
#   npm run n8n:up
set -eu
cd "$(dirname "$0")/.."

command -v openssl >/dev/null || { echo "openssl is required" >&2; exit 1; }
to_n8n=$(openssl rand -hex 32)
to_convex=$(openssl rand -hex 32)

npx convex env set CONVEX_TO_N8N_SECRET "$to_n8n" >/dev/null
npx convex env set N8N_TO_CONVEX_SECRET "$to_convex" >/dev/null
echo "✓ Stored CONVEX_TO_N8N_SECRET and N8N_TO_CONVEX_SECRET in your Convex deployment"

[ -f n8n/.env ] || cp n8n/.env.example n8n/.env
chmod 600 n8n/.env
tmp=$(mktemp)
grep -vE '^(LENDLOOP_CONVEX_TO_N8N_SECRET|LENDLOOP_N8N_TO_CONVEX_SECRET)=' n8n/.env > "$tmp" || true
printf 'LENDLOOP_CONVEX_TO_N8N_SECRET=%s\nLENDLOOP_N8N_TO_CONVEX_SECRET=%s\n' "$to_n8n" "$to_convex" >> "$tmp"
mv "$tmp" n8n/.env
chmod 600 n8n/.env
echo "✓ Wrote both secrets to n8n/.env (git-ignored)"

if ! grep -qE '^LENDLOOP_CONVEX_SITE_URL=.+' n8n/.env; then
  echo "! Set LENDLOOP_CONVEX_SITE_URL in n8n/.env before starting n8n (see the README)."
fi
