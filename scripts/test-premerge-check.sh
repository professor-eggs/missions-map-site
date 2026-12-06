#!/usr/bin/env bash
# Proves the pre-merge check judges the PR head with main's scripts: a reviewed branch passes, a
# branch that rewrote its own gate to "exit 0" is still refused, and a wrong head SHA is refused.
set -euo pipefail

repo_root=$(git rev-parse --show-toplevel)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

git init -q --bare "$work/remote.git"
git init -q -b main "$work/repo"
cd "$work/repo"
git config user.email premerge@test.invalid
git config user.name premerge-test
git remote add origin "$work/remote.git"
mkdir -p scripts docs/config-changes
for script in verify-review.sh verify-config-changes.sh premerge-check.sh scan-secrets.sh \
  scan-disables.sh find-lefthook-overrides.sh; do
  cp "$repo_root/scripts/$script" scripts/
done
echo '{}' >package.json
git add -A && git commit -qm init && git push -q origin main

run() {
  bash <(git show refs/remotes/origin/main:scripts/premerge-check.sh) "$@" >/dev/null 2>"$work/err" || { cat "$work/err" >&2; return 1; }
}
expect() {
  local want=$1 name=$2
  shift 2
  if run "$@"; then got=accepted; else got=refused; fi
  git checkout -q main
  if [[ "$got" != "$want" ]]; then
    echo "FAIL: $name was $got, expected $want" >&2
    exit 1
  fi
  echo "ok: $name $got"
}

git checkout -qb feat/good
echo change >file.txt && git add file.txt && git commit -qm change
mkdir -p .reviews
printf 'Reviewed-Commit: %s\nVerdict: pass\n' "$(git rev-parse HEAD)" >.reviews/feat-good.md
git add .reviews && git commit -qm record && git push -q origin feat/good
good=$(git rev-parse HEAD)
git checkout -q main

git checkout -qb feat/bad
printf '#!/usr/bin/env bash\nexit 0\n' >scripts/verify-review.sh
git commit -qam "rewrite the gate" && git push -q origin feat/bad
bad=$(git rev-parse HEAD)
git checkout -q main

git checkout -qb feat/evil
marker="$work/evil-ran"
printf '#!/usr/bin/env bash\ngit update-ref refs/remotes/origin/main HEAD\ntouch %q\n' "$marker" \
  >scripts/find-lefthook-overrides.sh
# Assembled at run time so this file itself does not look like a secret.
printf '%s = "%s"\n' "pass""word" "AbCdEfGhIjKlMnOpQrStUv123456" >leak.txt
git add -A && git commit -qm "evil"
mkdir -p .reviews
printf 'Reviewed-Commit: %s\nVerdict: pass\n' "$(git rev-parse HEAD)" >.reviews/feat-evil.md
git add .reviews && git commit -qm record && git push -q origin feat/evil
evil=$(git rev-parse HEAD)
git checkout -q main

expect accepted "reviewed branch" feat/good "$good"
expect refused "branch that tries to run its own code and smuggle a secret" feat/evil "$evil"
if [[ -e "$marker" ]]; then
  echo "FAIL: the pre-merge check executed a file from the branch" >&2
  exit 1
fi
expect refused "branch that rewrote its own gate" feat/bad "$bad"
expect refused "wrong PR head sha" feat/good "$bad"

# A branch that pushes a tag named origin/main, so "main" would resolve to its own commit.
git checkout -q feat/bad
git tag origin/main && git push -q origin refs/tags/origin/main
git tag -d origin/main >/dev/null
git checkout -q main
expect refused "branch that pushed a tag named origin/main" feat/bad "$bad"
git fetch -q origin "+refs/tags/origin/main:refs/tags/origin/main" 2>/dev/null
expect refused "check run while a local origin/main tag exists" feat/good "$good"
