#!/usr/bin/env bash
# AGENTS.md bans inline lint disables. Oxlint only reports unused ones, so this fails on any added
# `oxlint-disable` or `eslint-disable` directive. Pre-commit: staged diff. CI: branch vs origin/main.
set -euo pipefail

# premerge-check.sh pins this to main's exact commit so the branch under check cannot move it.
base_ref=${BASE_REF:-origin/main}

if [[ "${1:-}" == "--staged" ]]; then
  diff=$(git diff --cached -U0 -- . ':(exclude)AGENTS.md' ':(exclude)docs/**' ':(exclude)scripts/scan-disables.sh')
else
  if ! base=$(git merge-base HEAD "$base_ref" 2>/dev/null); then
    echo "Cannot find $base_ref to scan against. Run: git fetch origin main" >&2
    exit 1
  fi
  diff=$(git diff -U0 "$base" HEAD -- . ':(exclude)AGENTS.md' ':(exclude)docs/**' ':(exclude)scripts/scan-disables.sh')
fi

if grep -E '^\+[^+]' <<<"$diff" | grep -Eq '(oxlint|eslint)-disable'; then
  echo "An inline lint disable was added. Fix the cause, or propose a rule change in docs/config-changes/." >&2
  exit 1
fi
