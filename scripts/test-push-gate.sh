#!/usr/bin/env bash
# Proves the pre-push gate in a throwaway repository with a local bare remote:
# refuses an unreviewed branch, refuses `git push origin <already-pushed-branch>:main`
# (the case lefthook commands used to skip), and accepts a branch with a committed passing record.
set -euo pipefail

repo_root=$(git rev-parse --show-toplevel)
lefthook="$repo_root/node_modules/.bin/lefthook"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

git init -q --bare "$work/remote.git"
git init -q -b main "$work/repo"
cd "$work/repo"
git config user.email gate@test.invalid
git config user.name gate-test
git remote add origin "$work/remote.git"
mkdir -p scripts .lefthook/pre-push
cp "$repo_root/scripts/verify-review.sh" scripts/
cp "$repo_root/.lefthook/pre-push/gate.sh" .lefthook/pre-push/
printf 'pre-push:\n  scripts:\n    "gate.sh":\n      runner: bash\n      use_stdin: true\n' >lefthook.yml
printf '{"scripts":{"ci:local":"true"}}\n' >package.json
git add -A && git commit -qm "chore: init" && git push -q --no-verify origin main
"$lefthook" install >/dev/null

expect() {
  local want=$1 name=$2
  shift 2
  if "$@" >/dev/null 2>&1; then got=accepted; else got=refused; fi
  if [[ "$got" != "$want" ]]; then
    echo "FAIL: $name was $got, expected $want" >&2
    exit 1
  fi
  echo "ok: $name $got"
}

git checkout -qb feat/x
echo change >file.txt && git add file.txt && git commit -qm "feat: change"
expect refused "unreviewed branch" git push origin feat/x

mkdir -p .reviews
printf 'Reviewed-Commit: %s\nVerdict: pass\n' "$(git rev-parse HEAD)" >.reviews/feat-x.md
git add .reviews && git commit -qm "chore(review): record"
expect accepted "reviewed branch" git push -u origin feat/x
expect refused "already-pushed branch to main" git push origin feat/x:main
