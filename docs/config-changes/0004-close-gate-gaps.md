# 0004: Closing the gaps the first review found in the gates

- Status: approved by Xavier on 2026-12-01
- Files: `scripts/verify-review.sh`, `scripts/verify-config-changes.sh`, `scripts/scan-secrets.sh`
  (new), `scripts/setup-cloud-env.sh`, `lefthook.yml`, `.github/workflows/ci.yml`
- Requested by: guardrails thread, 2026-12-01, after adversarial review round 1

## The change

1. **Push gate** (`verify-review.sh`, `lefthook.yml` `use_stdin: true`): reads the refs git is
   actually pushing instead of the checked-out branch. For each pushed branch it reads the review
   record from the pushed commit (`git show <sha>:.reviews/<branch>.md`), not the working tree.
   It refuses pushes to `main`, pushes of a commit other than the checked-out HEAD, and pushes from
   a dirty working tree (local CI runs on the working tree, so it must equal what is pushed).
2. **Config gate** (`verify-config-changes.sh`): only a newly added proposal counts; editing or
   deleting an old one no longer satisfies the check. It now also covers `package.json` scripts,
   `wrangler.jsonc`, `.prettierignore`, `.editorconfig`, `AGENTS.md`, `CLAUDE.md`,
   `.claude/agents/`, and the `adversarial-review` skill. In CI mode it fails when `origin/main`
   cannot be found instead of silently comparing HEAD with itself.
3. **Secret scan** (`scan-secrets.sh`): moved out of `lefthook.yml` into a script; also catches
   unquoted values, bearer tokens and PEM private keys; runs in CI over the whole branch as well as
   at commit time. It never prints the matched text.
4. **CI** (`ci.yml`): adds `npm run seed:check` and the branch secret scan as explicit steps.
5. **Setup** (`setup-cloud-env.sh`): installs dependencies when lefthook is missing and fails loudly
   if the git hooks cannot be installed, instead of `|| true`.

## Why

Adversarial review round 1 of the guardrails PR showed that each gate could be passed without
meeting it: `git push origin main` from `main` skipped the review check; `git push origin other:other`
checked the wrong branch; an uncommitted record passed; touching an old proposal satisfied the
config check; `package.json` scripts (`ci:local`, `check`) and the reviewer definition could be
weakened without a proposal; a fresh container could end up with no hooks at all, silently.

## Before and after

|              | Before (current)                                      | After (proposed)                                                                                                                                                                             |
| ------------ | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What it does | Checks the checked-out branch and working-tree record | Checks every pushed ref against a record committed in that ref                                                                                                                               |
| What we gain |                                                       | Gates that hold under the obvious bypasses; the PR carries its record                                                                                                                        |
| What we lose | Nothing                                               | You must check out the branch you push and have a clean tree; changes to `AGENTS.md` and `package.json` scripts now need a proposal; a session with no `node_modules` runs `npm ci` at start |

## Verdict

**Conditional**: better whenever agents push, which is every push in this project. Worse only for
small friction: editing `AGENTS.md` or an npm script now needs a short proposal, and pushing a
branch you have not checked out is refused. This project is in the first case.

## Alternatives considered

- Exempting `main` as before and relying on GitHub branch protection: protection is not configured
  and is outside this repo's files, so the local gate is the only rail.
- Running act against a clean `git worktree` of the pushed commit instead of requiring a clean tree:
  more robust but slower and more complex; requiring a clean HEAD gets the same guarantee simply.
- A pinned third-party secret scanner (for example gitleaks): stronger, but a new dependency; can
  follow in its own proposal if the regex scan proves too weak.

## Not applied here, for your decision

Reviewers also suggested tightening `.claude/settings.json`: deny patterns that match anywhere in a
command (`*--no-verify*`, `*LEFTHOOK*`, `*core.hooksPath*`, `git push*--force*`, `git push*+*`) and
adding `package.json`, `wrangler.jsonc`, `AGENTS.md`, `.claude/agents/**`, `.claude/hooks/**` and
the review skill to the `ask` list. These change agents' own permissions, so they are left for your
call rather than applied by an agent.
