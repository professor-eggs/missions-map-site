# 0005: Fixes from the second review of the gates

- Status: approved by Xavier on 2026-12-01
- Files: `lefthook.yml`, `.lefthook/pre-push/gate.sh` (new), `scripts/verify-config-changes.sh`,
  `scripts/scan-secrets.sh`, `scripts/scan-disables.sh` (new), `scripts/test-push-gate.sh` (new),
  `scripts/setup-cloud-env.sh`, `.actrc`, `.gitignore`, `.github/workflows/ci.yml`,
  `vitest.config.ts`, `AGENTS.md`, `.claude/skills/adversarial-review/SKILL.md`
- Requested by: guardrails thread, 2026-12-01, after adversarial review round 2

## The change

1. **Pre-push runs as a lefthook script, not commands.** Lefthook 2.2.4 skips pre-push _commands_
   when it finds no changed "push files". Reproduced: after `git push -u origin feat/x`,
   `git push origin feat/x:main` skipped both the review check and local CI and moved `main`.
   Scripts always run. `.lefthook/pre-push/gate.sh` runs the review check, then local CI.
   `scripts/test-push-gate.sh` proves it against a throwaway bare remote and runs in CI.
2. **Config gate covers nested and local configs.** `.oxlintrc.json`, `.oxfmtrc.json`,
   `tsconfig*.json`, `vitest.config.*` and `knip.json` now match at any depth (oxlint and tsc load
   nested ones). `lefthook*.yml`, `.lefthook/`, and `.gitignore` are added. `lefthook-local.yml`
   (which can switch off hooks) is gitignored.
3. **Tests under `src/` and `tests/` run.** Vitest's `include` was `cli/**` only, so the domain
   tests AGENTS.md requires would have been silently skipped.
4. **Inline disables are caught.** `scan-disables.sh` fails on any added `oxlint-disable` or
   `eslint-disable`, at commit time and in CI. Oxlint alone only reports unused ones.
5. **Secret scan is wider.** Key names with prefixes or suffixes (`SECRET_KEY`,
   `aws_secret_access_key`), and GitHub, Stripe/OpenAI-style and AWS key formats.
6. **Supply chain pinned.** The act tarball is checked against its SHA-256 (matches the release's
   `checksums.txt`), and the runner image is pinned by digest in `.actrc` and the setup script.
7. **Review record is an attestation, said plainly.** `AGENTS.md` says the gate proves the record
   matches the code, not that reviewers ran; the record now quotes each reviewer's verdict line.

## Why

Adversarial review round 2 of the guardrails PR. Items 1 and 2 were reproduced bypasses of the
push gate and the config gate. Item 3 would have made `npm test` pass with failing domain tests.

## Before and after

|              | Before (current)                                   | After (proposed)                                                                                    |
| ------------ | -------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| What it does | Gates that a no-diff push or a nested config evade | Gates that run on every push and see nested and local configs                                       |
| What we gain |                                                    | No known bypass short of editing hooks, which needs a proposal                                      |
| What we lose | Nothing                                            | Updating the runner image now means changing a digest (a proposal); a few more files need proposals |

## Verdict

**Strictly better** for the gates: nothing that passed legitimately before fails now, except
committing a nested tool config or a lint disable, which the rules already forbade.

## Alternatives considered

- Pre-push via a hand-written `.git/hooks/pre-push`: works, but lefthook would overwrite it on sync;
  a lefthook script keeps one hook manager.
- gitleaks instead of the regex scan: stronger, but a new binary to pin; still open as a follow-up.

## Not applied here, for your decision

Same as 0004: deny patterns that match anywhere in a command and a wider `ask` list in
`.claude/settings.json` change agents' own permissions, so they wait for you.
