#!/usr/bin/env bash
# Links the agent skills that ship inside the installed Solid packages into .claude/skills/,
# so the skills always match package-lock.json (proposal 0002). The links are git-ignored.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .claude/skills
# An explicit list, matching .gitignore, so a new skill in a package update is never linked
# (or committed) unseen. A listed skill that is missing fails loudly.
skills=(
  node_modules/solid-js/skills/solid-2.0
  node_modules/solid-js/skills/solid-2.0-cheatsheet
  node_modules/solid-js/skills/reactivity-diagnostics
  node_modules/@solidjs/diagnostics/skills/agent-loops
)
for skill in "${skills[@]}"; do
  if [[ ! -d "$skill" ]]; then
    echo "Missing Solid skill: $skill (did the package drop or rename it?)" >&2
    exit 1
  fi
  ln -sfn "../../$skill" ".claude/skills/$(basename "$skill")"
done
