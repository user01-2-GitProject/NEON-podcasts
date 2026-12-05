#!/usr/bin/env bash
# Turn a dotenv file into a Cloud Run --env-vars-file (YAML). Prints to stdout.
# Usage: scripts/gcp-env.sh .env.production > gcp.env.yaml
set -euo pipefail
grep -vE '^\s*(#|$)' "${1:?dotenv file}" | grep -vE '^(VERCEL|NX_|TURBO_)' | while IFS= read -r line; do
  key="${line%%=*}"; val="${line#*=}"
  val="${val%\"}"; val="${val#\"}"
  printf '%s: "%s"\n' "$key" "$(printf '%s' "$val" | sed 's/\\/\\\\/g; s/"/\\"/g')"
done
echo 'AUTH_TRUST_HOST: "true"'
# Cloud Run needs a longer outbound fetch timeout than the 60s code default
# (lib/request-timeout.ts) or multi-host generation fails. --env-vars-file
# replaces every env var on the service, so pin it here unless the dotenv sets it.
grep -qE '^OUTBOUND_FETCH_TIMEOUT_MS=' "$1" || echo 'OUTBOUND_FETCH_TIMEOUT_MS: "180000"'
