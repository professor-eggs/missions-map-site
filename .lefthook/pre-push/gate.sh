#!/usr/bin/env bash
# The pre-push gate. It is a lefthook *script*, not a command, on purpose: lefthook skips pre-push
# commands when it finds no changed "push files", which let `git push origin <pushed-branch>:main`
# through without any check. Scripts always run. Stdin carries git's pre-push ref lines.
set -euo pipefail

bash scripts/verify-review.sh
npm run ci:local </dev/null
