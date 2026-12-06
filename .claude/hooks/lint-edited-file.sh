#!/usr/bin/env bash
# PostToolUse hook: format and lint the file Claude just edited, and feed problems straight back.
# Exit 2 = blocking feedback shown to Claude, so it fixes the issue before moving on.
set -uo pipefail
file=$(jq -r '.tool_input.file_path // empty')
[[ -z "$file" || ! -f "$file" ]] && exit 0
case "$file" in
  *.ts|*.tsx|*.js|*.mjs|*.svelte) ;;
  *) exit 0 ;;
esac
cd "$CLAUDE_PROJECT_DIR" || exit 0
npx --no-install oxfmt "$file" >/dev/null 2>&1
if ! out=$(npx --no-install oxlint --format unix "$file" 2>&1); then
  echo "oxlint found problems in $file. Fix the code; do not disable rules or change config:" >&2
  echo "$out" >&2
  exit 2
fi
exit 0
