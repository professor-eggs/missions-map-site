# 0008: Fixes from the fifth and sixth reviews of the gates

- Status: approved by Xavier on 2026-12-01
- Files: `scripts/premerge-check.sh` (new), `scripts/find-lefthook-overrides.sh` (new), `.gitignore`, `scripts/test-premerge-check.sh` (new),
  `scripts/verify-config-changes.sh`, `scripts/scan-secrets.sh`, `scripts/verify-review.sh`,
  `scripts/setup-cloud-env.sh`, `lefthook.yml`, `.github/workflows/ci.yml`,
  `.claude/skills/adversarial-review/SKILL.md`
- Requested by: guardrails thread, 2026-12-01, after adversarial review round 5

## The change

1. **The pre-merge check becomes a script, run from main's copy.** Proposal 0007's step written
   in the skill had a bug: fetching two branches at once made it check `main` instead of the PR.
   `premerge-check.sh` fetches the PR branch into its own ref, confirms it is exactly the PR's head
   commit, runs main's review gate on it, and lists every config or rail file the PR changes using
   main's own config classifier (which covers `package.json` scripts, `.actrc`, lint and TS configs,
   AGENTS.md, and the rest). Any listed change makes the PR high risk, so it waits for Xavier.
   `test-premerge-check.sh` proves a branch that rewrote its own gate to "exit 0" is refused.
2. **Local override files stop session setup.** A `lefthook-local.yml` can switch off the very hook
   that looks for it, so setup now refuses to finish while one exists, and the comments no longer
   claim the in-hook check is a real stop.
3. **The CI secret scan includes merge commits**, so a secret added while resolving a conflict is
   caught. It also reads files git thinks are binary, and refuses added key files (`.pem`, `.p12`,
   `.key`, `.env`, `.dev.vars` and similar) outright.
4. **Every lefthook override name is caught** (round 6). Lefthook also loads `lefthook-local.json`,
   `.toml`, `.yaml` and `.config/lefthook-local.*`, not just `lefthook-local.yml`. One shared script
   now finds all of them for setup, commit and push, all are gitignored, and committing one needs a
   proposal.
5. **`wrangler.json`, `wrangler.toml` and `.npmrc` count as config** (round 6). Wrangler prefers
   `wrangler.json` over the reviewed `wrangler.jsonc`, so adding one could silently redirect a deploy
   or the production database.
6. **The pre-merge check reruns main's secret, lint-disable and config scans** on the PR head, in
   case the branch was pushed with hooks bypassed.

## Why

Round 5's security reviewer reproduced the FETCH_HEAD bug and listed the rail files the old
hand-written path list missed. Round 6 reproduced the other override names and `wrangler.json`.

## Before and after

|              | Before (current)                                   | After (proposed)                                                                  |
| ------------ | -------------------------------------------------- | --------------------------------------------------------------------------------- |
| What it does | Merge recheck could inspect main instead of the PR | Checks the exact PR head with main's scripts                                      |
| What we gain |                                                    | A rewritten gate on a branch cannot vouch for itself; full rail list              |
| What we lose | Nothing                                            | A session with a local override file will not start its setup until it is deleted |

## Verdict

**Strictly better.**

## Still outside what these checks can do

Client-side checks can always be bypassed by an agent that is set on it. GitHub branch protection
on `main` is the server-side backstop and needs Xavier to turn it on.
