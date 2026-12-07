# 0006: Fixes from the third review of the gates

- Status: approved by Xavier on 2026-12-01
- Files: `scripts/scan-secrets.sh`, `scripts/test-secret-scan.sh` (new),
  `scripts/setup-cloud-env.sh`, `.claude/settings.json` (SessionStart timeout only),
  `.claude/skills/adversarial-review/SKILL.md`, `.github/workflows/ci.yml`
- Requested by: guardrails thread, 2026-12-01, after adversarial review round 3

## The change

1. **Secret scan catches Google API keys.** Adds `AIza…` keys and `?key=` / `&key=` query
   parameters, the shapes a `GOOGLE_MAPS_API_KEY` takes in a pasted Places URL.
   `scripts/test-secret-scan.sh` proves every pattern fires (and that ordinary code does not),
   and runs in CI. Its samples are assembled at run time, so the test file is not itself flagged.
2. **Hooks are installed first at session start.** `setup-cloud-env.sh` now runs `npm ci` (if
   needed) and `lefthook install` before starting Docker, downloading act or pulling the image, and
   the SessionStart timeout goes from 120 s to 600 s. Before, a slow `npm ci` could time the hook
   out before the git hooks existed, and nothing would warn.
3. **Merge-time recheck.** The adversarial-review skill gains a step 8: before merging any PR,
   re-run `verify-review.sh` against the exact PR head, so a branch pushed from a session without
   hooks cannot be merged.

## Why

Round 3 reproduced a Places URL with a live-shaped key passing the scan, and showed that a session
start timeout leaves pushes unchecked with no error.

## Before and after

|              | Before (current)                         | After (proposed)                                                |
| ------------ | ---------------------------------------- | --------------------------------------------------------------- |
| What it does | Misses Google keys; hooks installed last | Catches them; hooks installed first; merge rechecks             |
| What we gain |                                          | The one project API key is covered; no silent hook-less session |
| What we lose | Nothing                                  | Session start can take up to 10 minutes on a cold container     |

## Verdict

**Strictly better**: no legitimate commit or push that passed before fails now; the only cost is a
longer allowed session start, which is a ceiling, not a typical time.

## Alternatives considered

- gitleaks: still a reasonable follow-up, as noted in 0004.
- A hand-written pre-push hook that does not depend on `node_modules`: would survive a missing
  install, but duplicates lefthook; the merge-time recheck covers the same risk.
