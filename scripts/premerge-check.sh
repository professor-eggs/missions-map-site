#!/usr/bin/env bash
# Pre-merge check, meant to be run from MAIN's copy (see the adversarial-review skill, step 8):
#   git fetch -q --no-tags origin +refs/heads/main:refs/remotes/origin/main
#   bash <(git show refs/remotes/origin/main:scripts/premerge-check.sh) <branch> <pr-head-sha>
# Uses only main's scripts, so a branch that rewrote its own gate cannot vouch for itself.
# Nothing from the branch is executed: main is pinned by full ref name (a tag called origin/main
# cannot stand in for it), tags are never fetched, and the branch is checked in a throwaway
# worktree created with hooks off, so the caller's checkout is never switched.
set -euo pipefail

branch=${1:?usage: premerge-check.sh <branch> <pr-head-sha>}
expected=${2:?usage: premerge-check.sh <branch> <pr-head-sha>}

if git show-ref --quiet --verify refs/tags/origin/main; then
  echo "A tag named origin/main exists; it can impersonate main. Delete it: git tag -d origin/main" >&2
  exit 1
fi

git fetch -q --no-tags origin "+refs/heads/main:refs/remotes/origin/main" \
  "+refs/heads/$branch:refs/remotes/origin/$branch"
main_sha=$(git rev-parse --verify --end-of-options 'refs/remotes/origin/main^{commit}')
actual=$(git rev-parse --verify --end-of-options "refs/remotes/origin/$branch^{commit}")
if [[ "$actual" != "$expected" ]]; then
  echo "origin/$branch is $actual, but the PR head is $expected. Stop." >&2
  exit 1
fi

# Copy main's scripts out before the branch's files exist anywhere on disk.
trusted=$(mktemp -d)
cleanup() {
  git worktree remove --force "$trusted/wt" >/dev/null 2>&1 || true
  rm -rf "$trusted"
}
trap cleanup EXIT
for script in verify-review.sh scan-secrets.sh scan-disables.sh verify-config-changes.sh; do
  git show "$main_sha:scripts/$script" >"$trusted/$script"
done
export BASE_REF="$main_sha"

git -c core.hooksPath=/dev/null worktree add -q --detach "$trusted/wt" "$actual"
cd "$trusted/wt"

zero=0000000000000000000000000000000000000000
printf 'refs/heads/%s %s refs/heads/%s %s\n' "$branch" "$actual" "$branch" "$zero" |
  bash "$trusted/verify-review.sh"

bash "$trusted/scan-secrets.sh"
bash "$trusted/scan-disables.sh"
bash "$trusted/verify-config-changes.sh"

changed=$(bash "$trusted/verify-config-changes.sh" --list)
if [[ -n "$changed" ]]; then
  echo "This PR changes config or rail files, so it is HIGH RISK and waits for Xavier:" >&2
  echo "$changed" | sed 's/^/  /' >&2
fi
echo "Pre-merge check passed for $branch at $actual."
