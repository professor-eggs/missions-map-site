#!/usr/bin/env bash
# Proves the config-change gate: editing or renaming a config needs a NEW proposal, and editing an
# old proposal does not count as one.
set -euo pipefail

gate="$(git rev-parse --show-toplevel)/scripts/verify-config-changes.sh"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git init -q "$work"
cd "$work"
git config user.email gate@test.invalid
git config user.name gate-test
mkdir -p docs/config-changes
echo '{}' >.oxlintrc.json
echo '{}' >package.json
echo old >docs/config-changes/0001-old.md
git add -A && git commit -qm init

expect() {
  local want=$1 name=$2
  if bash "$gate" --staged >/dev/null 2>&1; then got=accepted; else got=refused; fi
  git reset -q --hard
  git clean -qfd
  if [[ "$got" != "$want" ]]; then
    echo "FAIL: $name was $got, expected $want" >&2
    exit 1
  fi
  echo "ok: $name $got"
}

echo '{"rules":{}}' >.oxlintrc.json && git add -A
expect refused "config edit without a proposal"
mkdir old && git mv .oxlintrc.json old/oxlintrc.bak
expect refused "config renamed away without a proposal"
echo '{"rules":{}}' >.oxlintrc.json && echo edited >docs/config-changes/0001-old.md && git add -A
expect refused "config edit with only an old proposal touched"
echo '{"pre-push":{"skip":true}}' >lefthook-local.json && git add -f lefthook-local.json
expect refused "committing a lefthook-local.json override without a proposal"
echo '{"name":"x"}' >wrangler.json && git add wrangler.json
expect refused "adding wrangler.json without a proposal"
echo '{"name":"x"}' >wrangler.preview.jsonc && git add wrangler.preview.jsonc
expect refused "adding a second wrangler config without a proposal"
mkdir -p deploy && echo '{"name":"x"}' >deploy/wrangler.staging.jsonc && git add deploy
expect refused "adding a nested wrangler config without a proposal"
echo '{"rules":{}}' >.oxlintrc.json && echo new >docs/config-changes/0002-new.md && git add -A
expect accepted "config edit with a new proposal"
