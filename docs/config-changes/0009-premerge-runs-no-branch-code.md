# 0009: The pre-merge check never runs code from the branch it is checking

- Status: approved by Xavier on 2026-12-01
- Files: `scripts/premerge-check.sh`, `scripts/verify-review.sh`, `scripts/scan-secrets.sh`,
  `scripts/scan-disables.sh`, `scripts/verify-config-changes.sh`, `scripts/test-premerge-check.sh`
- Requested by: guardrails thread, 2026-12-01, after the final security check

## The change

1. **Main's scripts are copied out before the branch is checked out**, and main's exact commit is
   pinned. Before, main's review script called a helper from the checked-out branch, and that
   helper could quietly repoint "main" at fake, always-passing scripts. The reviewer reproduced a
   branch with a secret and an unproposed rail change passing the whole check that way.
2. **The review script no longer calls any other script file**; the override check is written
   inline. The scans take the pinned main commit as their base (`BASE_REF`).
3. **The branch is checked in a throwaway worktree created with hooks off**, so the branch's own
   hook config cannot run and the caller's checkout is never switched to the branch.
4. **Main is named by its full ref and tags are never fetched.** A recheck found that a branch could
   push a tag literally called `origin/main`, which git would prefer over the real main, making the
   attacker's commit the "trusted" one. The check now refuses to run while such a tag exists.
5. **Renaming a file to a key-file name** (for example to `.pem` or `.dev.vars`) is now caught.
6. The test gains both attacks: a branch that tries to run its own code and slip in a
   secret. It is refused, and the test fails if any branch file is executed.

## Why

The final security check found that the pre-merge check, which is meant to judge a branch using
only main's trusted scripts, could be made to run the branch's own code.

## Before and after

|              | Before (current)                           | After (proposed)                                     |
| ------------ | ------------------------------------------ | ---------------------------------------------------- |
| What it does | Branch code could run during its own check | Only main's copied scripts run                       |
| What we gain |                                            | The merge check cannot be talked round by the branch |
| What we lose | Nothing                                    | Nothing                                              |

## Verdict

**Strictly better.**
