#!/usr/bin/env bash
# Prints any lefthook local override in the working tree. Lefthook loads every one of these
# names, and each can skip any hook, so their presence alone means the gates may be off.
set -euo pipefail

shopt -s nullglob dotglob
for candidate in lefthook-local.* .lefthook-local.* .config/lefthook-local.* .lefthook-local; do
  # A name without a wildcard is kept even when nothing matches, so test that it exists.
  [[ -e "$candidate" ]] && echo "$candidate"
done
exit 0
