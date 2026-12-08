#!/usr/bin/env bash
# Fails if added lines look like a secret: a key-like name assigned a long value (quoted or not),
# a bearer token, or a PEM private key. Pre-commit: scans the staged diff. CI: scans the branch
# against origin/main, so commits made without hooks are still caught before merge.
set -euo pipefail

# premerge-check.sh pins this to main's exact commit so the branch under check cannot move it.
base_ref=${BASE_REF:-origin/main}

if [[ "${1:-}" == "--staged" ]]; then
  diff=$(git diff --cached --text -U0)
  files=$(git diff --cached --no-renames --name-only --diff-filter=A)
else
  if ! base=$(git merge-base HEAD "$base_ref" 2>/dev/null); then
    echo "Cannot find $base_ref to scan against. Run: git fetch origin main" >&2
    exit 1
  fi
  # Every commit's own patch (merges included), not the net diff: a secret added then removed is
  # still in history.
  diff=$(git log -p -m --text -U0 --format= "$base"..HEAD)
  files=$(git log --no-renames --name-only -m --diff-filter=A --format= "$base"..HEAD)
fi

added=$(grep -E '^\+' <<<"$diff" | grep -vE '^\+\+\+ ' || true)
# A Secrets Store binding names its secret ("secret_name": "MISSIONS_MAP_PROD_TURNSTILE_SECRET_KEY");
# the name is not the secret, so that one pair is dropped before scanning and the rest of the
# line is still checked. Only upper-case names with underscores are dropped (Xavier, 2026-12-04).
added=$(sed -E 's/"secret_name"[[:space:]]*:[[:space:]]*"[A-Z][A-Z0-9]*(_[A-Z0-9]+)+"//g' <<<"$added")

# Key and credential files are refused outright, whatever their contents.
if grep -Eiq '(\.(pem|p12|pfx|key|der|jks|keystore)$|(^|/)\.dev\.vars|(^|/)\.env($|\.))' <<<"$files"; then
  echo "A key or credential file was added. Keep it out of git (wrangler secrets or .dev.vars)." >&2
  exit 1
fi
patterns=(
  "(api[_-]?key|secret|password|passwd|token|credential|private[_-]?key|access[_-]?key)[A-Za-z0-9_-]*[\"']?[[:space:]]*[:=][[:space:]]*[\"']?[A-Za-z0-9_+/=.-]{16,}"
  '(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}'
  '(sk|rk)_(live|test)_[A-Za-z0-9]{16,}|sk-[A-Za-z0-9_-]{20,}'
  'AKIA[0-9A-Z]{16}'
  'AIza[0-9A-Za-z_-]{35}'
  '[?&](key|token|access_token|api_key|apikey)=[A-Za-z0-9_-]{16,}'
  'bearer[[:space:]]+[A-Za-z0-9_.=-]{20,}'
  '-----BEGIN [A-Z ]*PRIVATE KEY-----'
)

for pattern in "${patterns[@]}"; do
  if grep -Eiq -e "$pattern" <<<"$added"; then
    # The match is not printed, so a real secret does not end up in terminal or CI logs.
    echo "Possible secret in the changes (pattern: $pattern)." >&2
    echo "Use wrangler secrets or .dev.vars instead." >&2
    exit 1
  fi
done
