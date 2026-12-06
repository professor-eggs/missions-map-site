#!/usr/bin/env bash
# Any change to a tooling config, the rails or the deploy config must come with a NEW written
# proposal in docs/config-changes/. Editing or deleting an existing proposal does not count.
# Pre-commit (--staged): checks the staged files. CI: checks the branch against origin/main.
# --list: prints the config files the branch changes and exits 0 (used by premerge-check.sh).
# The branch modes fail closed
# when origin/main cannot be found). Renames count as delete plus add, so moving a config away
# is still a config change.
set -euo pipefail

# premerge-check.sh pins this to main's exact commit so the branch under check cannot move it.
base_ref=${BASE_REF:-origin/main}

# Tool configs match at any depth, because oxlint, tsc and vitest also load nested ones, and
# wrangler takes a config from any path with --config.
config_pattern='(^|/)(\.oxlintrc\.json|\.oxfmtrc\.json|tsconfig[^/]*\.json|vitest\.config\.[^/]+|knip\.json|wrangler[^/]*\.(json|jsonc|toml))$|^((\.config/)?\.?lefthook[^/]*\.(ya?ml|json|jsonc|toml)|\.lefthook(-local)?/.*|\.gitignore|\.gitattributes|\.npmrc|\.actrc|\.editorconfig|\.prettierignore|AGENTS\.md|CLAUDE\.md|\.github/workflows/.*|\.claude/settings\.json|\.claude/hooks/.*|\.claude/agents/.*|\.claude/skills/adversarial-review/.*|scripts/.*\.sh)$'
proposal_pattern='^docs/config-changes/[0-9]{4}-.+\.md$'

if [[ "${1:-}" == "--staged" ]]; then
  changed=$(git diff --cached --no-renames --name-only --diff-filter=ACMRD)
  added=$(git diff --cached --no-renames --name-only --diff-filter=A)
  old_package=$(git show HEAD:package.json 2>/dev/null || echo '{}')
  new_package=$(git show :package.json 2>/dev/null || echo '{}')
else
  if ! base=$(git merge-base HEAD "$base_ref" 2>/dev/null); then
    echo "Cannot find $base_ref to compare against. Run: git fetch origin main" >&2
    exit 1
  fi
  changed=$(git diff --no-renames --name-only --diff-filter=ACMRD "$base" HEAD)
  added=$(git diff --no-renames --name-only --diff-filter=A "$base" HEAD)
  old_package=$(git show "$base:package.json" 2>/dev/null || echo '{}')
  new_package=$(git show HEAD:package.json 2>/dev/null || echo '{}')
fi

config_changed=$(grep -E "$config_pattern" <<<"$changed" || true)
proposal_added=$(grep -E "$proposal_pattern" <<<"$added" || true)

# package.json scripts run the rails (check, ci:local, prepare); dependency bumps do not need a proposal.
if [[ "$(jq -S '.scripts // {}' <<<"$old_package")" != "$(jq -S '.scripts // {}' <<<"$new_package")" ]]; then
  config_changed=$(printf '%s\npackage.json (scripts)' "$config_changed" | sed '/^$/d')
fi

if [[ "${1:-}" == "--list" ]]; then
  [[ -n "$config_changed" ]] && echo "$config_changed"
  exit 0
fi

if [[ -n "$config_changed" && -z "$proposal_added" ]]; then
  echo "Config files changed without a new proposal:" >&2
  echo "$config_changed" | sed 's/^/  /' >&2
  echo "Add docs/config-changes/NNNN-<slug>.md using docs/config-changes/TEMPLATE.md, and get Xavier's sign-off." >&2
  exit 1
fi
