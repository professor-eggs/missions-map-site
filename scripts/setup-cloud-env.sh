#!/usr/bin/env bash
# Prepares a Claude Code on the web container for local CI. Idempotent; safe to run every session.
# Run by the SessionStart hook in .claude/settings.json.
set -euo pipefail

ACT_VERSION="0.2.99"
# SHA-256 of act_Linux_x86_64.tar.gz, matching the release's checksums.txt.
ACT_SHA256="244abf6b011257ae959be907d618a8243863991020190c9107e151b545e32cdd"
# Pinned by digest (act-24.04 as of 2026-12-01); must match .actrc.
RUNNER_IMAGE="catthehacker/ubuntu@sha256:041c3c06112706d01f607d8f127ccd6cf65589469063152aeca5550cad4e7a27"

# Hooks first: they are the rails, and the steps below can be slow enough to hit the
# SessionStart timeout. A failure here must be loud, never swallowed.
cd "$(dirname "$0")/.."
if [[ ! -x node_modules/.bin/lefthook ]]; then
  npm ci
fi
overrides=$(bash scripts/find-lefthook-overrides.sh)
if [[ -n "$overrides" ]]; then
  echo "A local lefthook override exists and can switch off every gate: $overrides. Delete it, then rerun this script." >&2
  exit 1
fi
if ! npx --no-install lefthook install >/dev/null; then
  echo "Could not install the git hooks. Commits and pushes are NOT checked until this is fixed." >&2
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  nohup dockerd >/tmp/dockerd.log 2>&1 &
  for _ in $(seq 1 30); do docker info >/dev/null 2>&1 && break; sleep 1; done
fi

if ! command -v act >/dev/null 2>&1; then
  tmp=$(mktemp -d)
  curl -fsSL "https://github.com/nektos/act/releases/download/v${ACT_VERSION}/act_Linux_x86_64.tar.gz" -o "$tmp/act.tgz"
  echo "$ACT_SHA256  $tmp/act.tgz" | sha256sum -c --quiet -
  tar -xzf "$tmp/act.tgz" -C "$tmp" act
  install -m 0755 "$tmp/act" /usr/local/bin/act
  rm -rf "$tmp"
fi

# Pull the runner image in the background so the first push does not wait on it.
if ! docker image inspect "$RUNNER_IMAGE" >/dev/null 2>&1; then
  nohup docker pull "$RUNNER_IMAGE" >/tmp/runner-pull.log 2>&1 &
fi

