# 0007: Fixes from the fourth review of the gates

- Status: approved by Xavier on 2026-12-01
- Files: `scripts/verify-config-changes.sh`, `scripts/scan-secrets.sh`, `scripts/verify-review.sh`,
  `scripts/setup-cloud-env.sh`, `scripts/test-config-gate.sh` (new), `scripts/test-secret-scan.sh`,
  `lefthook.yml`, `.github/workflows/ci.yml`, `.claude/skills/adversarial-review/SKILL.md`
- Requested by: guardrails thread, 2026-12-01, after adversarial review round 4

## The change

1. **Renaming a config counts as changing it.** The config check now treats a rename as a delete
   plus an add, so `git mv .oxlintrc.json somewhere-else` needs a proposal like any other edit.
2. **The CI secret scan reads every commit, not just the end result.** A secret added in one
   commit and deleted in the next is still caught, because it would still be in GitHub's history.
3. **The merge recheck uses main's copy of the check.** Before merging, the agent runs the push
   check from `main`, not from the branch (which could have edited its own check). If the PR
   touches the rails at all, it waits for Xavier.
4. **Local override files are refused.** If a `lefthook-local.yml` exists (it can switch every
   hook off) or git's hooks path is redirected, commits and pushes refuse and session setup warns.
5. **The review record must have exactly one verdict, and it must be pass.**
6. **The two GitHub actions CI uses are pinned to exact commits** (checkout v4.2.2, setup-node
   v4.4.0), like act and the runner image already are.
7. New test `test-config-gate.sh` and an add-then-remove case in `test-secret-scan.sh`, both in CI.

## Why

Round 4's security reviewer reproduced each of items 1 to 4 as a way past the gates.

## Before and after

|              | Before (current)                      | After (proposed)                                     |
| ------------ | ------------------------------------- | ---------------------------------------------------- |
| What it does | Four reproduced ways around the gates | Those four closed, each with a test                  |
| What we gain |                                       | Fewer silent bypasses; tighter merge check           |
| What we lose | Nothing                               | Updating an action means changing a SHA (a proposal) |

## Verdict

**Strictly better**: nothing legitimate is refused that was accepted before.

## A limit worth stating

These checks run inside the agent's own sandbox, so an agent set on bypassing them can always find
another route. They catch mistakes and lazy shortcuts well, not determined misuse. The strongest
backstop is GitHub branch protection on `main` (require a pull request; Xavier as the only one who
can merge high-risk changes), which only Xavier can turn on in the repository settings.
