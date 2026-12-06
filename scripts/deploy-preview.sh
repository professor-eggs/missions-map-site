#!/usr/bin/env bash
# Builds the site and deploys it to the preview Worker as static files (wrangler.preview.jsonc).
# The preview gets no Worker code, database or secrets: /api/atlas is a file that the project CLI
# writes from seed/seed.sql through the same data-layer function the Worker uses. Needs
# CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Deploys only a clean, committed tree whose seed
# matches data/, and records the commit it built. It may deploy a commit before review, on
# purpose: new builds go on the preview while they are reviewed.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

out=dist/preview

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Uncommitted changes: commit them first, so the preview shows only committed code." >&2
  exit 1
fi

npm run seed:check
npm run build

rm -rf "$out"
cp -R dist/client "$out"
# The client build's own Worker settings stay out of the static upload.
rm -f "$out/wrangler.json" "$out/.dev.vars"
mkdir -p "$out/api"
node cli/main.ts atlas export "$out/api/atlas"
git rev-parse HEAD >"$out/version.txt"
# /api/atlas carries the headers the Worker sends with it (src/server/answer.ts). Search engines
# should list only the production site, not this copy.
cat >"$out/_headers" <<'HEADERS'
/*
  X-Robots-Tag: noindex
/api/atlas
  Content-Type: application/json; charset=utf-8
  X-Content-Type-Options: nosniff
HEADERS

npx wrangler deploy --config wrangler.preview.jsonc
