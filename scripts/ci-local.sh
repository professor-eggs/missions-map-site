#!/usr/bin/env bash
# Runs .github/workflows/ci.yml locally with act, inside the same runner image GitHub uses.
# Fails closed: if Docker or act is missing, the push is blocked with instructions.
set -euo pipefail

if ! command -v act >/dev/null 2>&1 || ! docker info >/dev/null 2>&1; then
  echo "Local CI needs Docker and act. Run: bash scripts/setup-cloud-env.sh" >&2
  exit 1
fi

proxy_opts=""
if [[ -n "${HTTPS_PROXY:-}" && -f /root/.ccr/ca-bundle.crt ]]; then
  proxy_opts="-e HTTPS_PROXY=${HTTPS_PROXY} -e HTTP_PROXY=${HTTP_PROXY:-$HTTPS_PROXY} -e NODE_EXTRA_CA_CERTS=/ca.crt -e SSL_CERT_FILE=/ca.crt -v /root/.ccr/ca-bundle.crt:/ca.crt"
fi

# The platform's GitHub token is scoped to this session and breaks act's action downloads.
env -u GITHUB_TOKEN -u GH_TOKEN act workflow_dispatch --container-options "$proxy_opts" "$@"
