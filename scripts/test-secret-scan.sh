#!/usr/bin/env bash
# Proves each secret pattern in scan-secrets.sh fires, and that ordinary code does not.
# Samples are assembled at run time so this file itself never contains a secret-shaped string.
set -euo pipefail

scanner="$(git rev-parse --show-toplevel)/scripts/scan-secrets.sh"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git init -q "$work"
cd "$work"

filler=$(printf 'a1B2c3D4e5%.0s' 1 2 3 4)
must_block=(
  "CLOUDFLARE_API_TOKEN=${filler}"
  "SECRET_KEY = \"${filler}\""
  "Authorization: Bear""er ${filler}"
  "-----BEGIN RSA PRIV""ATE KEY-----"
  "gh""p_${filler}"
  "sk""_live_${filler}"
  "AK""IAABCDEFGHIJKLMNOP"
  "AI""za${filler:0:35}"
  "https://maps.googleapis.com/maps/api/place/details/json?place_id=x&ke""y=${filler}"
  # The secret_name rule drops only an upper-case name: a value that could be a real key, or a
  # secret elsewhere on the same line, is still caught.
  "\"secret""_name\": \"${filler}\""
  "\"secret""_name\": \"A${filler}_${filler}\""
  "\"secret""_name\": \"AK""IAABCDEFGHIJKLMNOP\""
  "\"secret""_name\": \"MISSIONS_MAP_PROD_TURNSTILE_SECRET_KEY\", \"api""_key\": \"${filler}\""
)
must_pass=(
  'const token: string = readToken();'
  '"password": "short"'
  '"url": "https://mfa.gov.jm/missions?page=2"'
  # A Secrets Store binding names its secret; the name is not the secret.
  '"secret_name": "MISSIONS_MAP_PROD_TURNSTILE_SECRET_KEY",'
  '{ "binding": "TURNSTILE_SECRET_KEY", "secret_name": "MISSIONS_MAP_PROD_TURNSTILE_SECRET_KEY" }'
)

check() {
  local want=$1 line=$2
  printf '%s\n' "$line" >sample.txt
  git add sample.txt
  if bash "$scanner" --staged >/dev/null 2>&1; then got=pass; else got=block; fi
  git rm -q --cached sample.txt
  if [[ "$got" != "$want" ]]; then
    echo "FAIL: expected $want, got $got for sample: ${line:0:24}..." >&2
    exit 1
  fi
}

for line in "${must_block[@]}"; do check block "$line"; done
for line in "${must_pass[@]}"; do check pass "$line"; done
# Binary-looking files and key files are still caught.
printf 'x\0y\n%s\n' "${must_block[0]}" >blob.bin && git add blob.bin
if bash "$scanner" --staged >/dev/null 2>&1; then
  echo "FAIL: a secret in a file with a NUL byte was not caught" >&2
  exit 1
fi
git rm -q --cached blob.bin
touch server.pem && git add server.pem
if bash "$scanner" --staged >/dev/null 2>&1; then
  echo "FAIL: an added .pem file was not refused" >&2
  exit 1
fi
git rm -q --cached server.pem

# Branch mode scans every commit, so a secret added and then removed is still caught.
git config user.email scan@test.invalid
git config user.name scan-test
git commit -q --allow-empty -m base
git update-ref refs/remotes/origin/main HEAD
printf '%s\n' "${must_block[0]}" >leak.txt && git add leak.txt && git commit -qm add
git rm -q leak.txt && git commit -qm remove
if bash "$scanner" >/dev/null 2>&1; then
  echo "FAIL: a secret added then removed on the branch was not caught" >&2
  exit 1
fi

echo "ok: ${#must_block[@]} secret samples blocked, ${#must_pass[@]} ordinary lines passed"
