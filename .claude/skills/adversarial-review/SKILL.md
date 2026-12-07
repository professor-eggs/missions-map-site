---
name: adversarial-review
description: Required before every push and pull request in this repo. Runs independent adversarial reviewer subagents on the strongest model over the branch diff, fixes findings, repeats until all pass, and records the result in .reviews/<branch>.md for the pre-push gate.
---

# Adversarial review

The pre-push hook refuses to push code that has not passed this review. Do not skip steps.

1. Make sure `npm run check` passes and everything is committed.
2. Find the range: `BASE=$(git merge-base HEAD origin/main)`; the range is `$BASE..HEAD`.
3. Start four `adversarial-reviewer` subagents **in parallel**, one per lens: `correctness`,
   `data-integrity`, `architecture`, `accessibility-security`. Give each only: the range, its
   lens, and the task title. Do not send your own reasoning, summaries or claims about the code.
4. For each blocking finding: verify it yourself by reading the code. Fix real ones with a commit.
   For one you believe is wrong, write down why; it will appear in the record.
5. If anything was fixed, repeat from step 1 with fresh reviewers (new subagents, not resumed
   ones). Stop after three rounds and escalate to Xavier with the open findings if reviewers still fail.
6. When all four return `pass`, write `.reviews/<branch with / replaced by ->.md`:

   ```
   Reviewed-Commit: <full SHA of HEAD at review time>
   Verdict: pass
   Rounds: <n>
   Risk: low | medium | high (see AGENTS.md; high waits for Xavier before merge)
   Reviewers: correctness, data-integrity, architecture, accessibility-security (opus)

   ## Final verdicts (quoted verbatim from each reviewer)
   - correctness: VERDICT: pass
   - data-integrity: VERDICT: pass
   - architecture: VERDICT: pass
   - accessibility-security: VERDICT: pass

   ## Findings fixed
   - ...
   ## Findings rejected, with reasons
   - ...
   ```

   Commit it with `chore(review): record adversarial review`. Only the record may change after
   the reviewed commit; any code change needs a new review.

7. Push, then paste the record's findings sections into the PR description.

8. Before merging any PR (yours or another agent's), run the **trusted copy from main** of the
   pre-merge check against the exact PR head. Never run the branch's own scripts for this: a branch
   pushed without hooks could have rewritten them.

   ```
   head=$(gh api repos/professor-eggs/missions-map-site/pulls/<number> --jq .head.sha)
   git fetch -q --no-tags origin +refs/heads/main:refs/remotes/origin/main
   bash <(git show refs/remotes/origin/main:scripts/premerge-check.sh) <branch> "$head"
   ```

   It fetches the branch into its own ref, checks that it is exactly the PR head, runs main's
   review gate on it, and lists any config or rail files the PR changes (using main's config
   classifier). Do not merge unless it exits 0. If it lists any config change, the PR is high risk
   and waits for Xavier's written go-ahead whatever the review says.
