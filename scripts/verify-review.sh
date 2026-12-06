#!/usr/bin/env bash
# Pre-push gate. Blocks a push unless each pushed branch carries, in the pushed commit itself, a
# passed adversarial review record for that exact code. Also blocks pushes to main (main changes
# only by merging a reviewed pull request) and pushes of anything other than the checked-out,
# clean HEAD, so that local CI (which runs on the working tree) tests exactly what is pushed.
# Reads git's pre-push lines from stdin: <local ref> <local sha> <remote ref> <remote sha>.
set -euo pipefail

zero=0000000000000000000000000000000000000000
head=$(git rev-parse HEAD)
status=0

fail() {
  echo "$1" >&2
  status=1
}

# A redirected hooks path skips the hooks. A lefthook-local.yml can skip this very script, so this
# check only catches an override that leaves the gate running; setup-cloud-env.sh is the real stop.
# Inlined, never `bash scripts/...`: premerge-check.sh runs this file on a checked-out PR branch,
# and must not execute any of that branch's files.
shopt -s nullglob dotglob
for override in lefthook-local.* .lefthook-local.* .config/lefthook-local.* .lefthook-local; do
  [[ -e "$override" ]] && fail "A local lefthook override exists ($override). Delete it; it can switch off the gates."
done
shopt -u nullglob dotglob
if [[ -n "$(git config --get core.hooksPath || true)" ]]; then
  fail "git config core.hooksPath is set, which bypasses the installed hooks. Unset it."
fi

if [[ -n "$(git status --porcelain)" ]]; then
  fail "The working tree has uncommitted or untracked changes. Commit or remove them before pushing, so local CI tests what is pushed."
fi

while read -r local_ref local_sha remote_ref _; do
  if [[ "$remote_ref" == "refs/heads/main" ]]; then
    fail "Do not push to main. Open a pull request; main changes only by merging a reviewed PR."
    continue
  fi
  [[ "$local_sha" == "$zero" ]] && continue # deleting a remote branch
  if [[ "$local_ref" != refs/heads/* ]]; then
    fail "Push a branch, not $local_ref."
    continue
  fi
  if [[ "$local_sha" != "$head" ]]; then
    fail "Check out ${local_ref#refs/heads/} before pushing it, so local CI runs on the pushed code."
    continue
  fi

  branch=${local_ref#refs/heads/}
  record=".reviews/${branch//\//-}.md"
  if ! body=$(git show "$local_sha:$record" 2>/dev/null); then
    fail "No committed adversarial review for '$branch' ($record). Run the adversarial-review skill and commit the record."
    continue
  fi

  reviewed=$(grep -m1 -oE '^Reviewed-Commit: [0-9a-f]{40}$' <<<"$body" | cut -d' ' -f2 || true)
  verdict=$(grep -oE '^Verdict: (pass|fail)$' <<<"$body" | cut -d' ' -f2 || true)

  if [[ -z "$reviewed" ]] || ! git cat-file -e "$reviewed^{commit}" 2>/dev/null; then
    fail "$record has no valid Reviewed-Commit line."
  elif [[ "$verdict" != "pass" ]]; then
    # Exactly one Verdict line, and it must read pass.
    fail "The last adversarial review of '$branch' did not pass. Fix the findings and review again."
  elif ! git diff --quiet "$reviewed" "$local_sha" -- . ':(exclude).reviews'; then
    fail "Code on '$branch' changed after the last review ($reviewed). Run the adversarial-review skill again."
  fi
done

exit "$status"
