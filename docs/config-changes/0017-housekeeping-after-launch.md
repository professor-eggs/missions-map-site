# 0017: Housekeeping after launch: stale lint override, AGENTS.md wording, secret-scan tests

- Status: approved by Xavier on 2026-12-06 (decision card "Approve both config proposals in PR 38", 19:31 UTC)
- Files: `.oxlintrc.json`, `AGENTS.md`, `scripts/test-secret-scan.sh`
- Requested by: agent session "Tidy secrets and guardrails" (Xavier's polish items 8 and 19, 2026-12-06)

## The change

Three small changes to files under the config-change process. None changes what a hook or a lint
rule allows in code that exists today.

1. `.oxlintrc.json`: remove the override that let `src/domain/xlsx/crc32.ts` use bitwise
   operators (added by proposal 0013 for the spreadsheet download's zip checksum). The spreadsheet
   download and that file were removed in PR #34, so the override points at nothing.

   ```diff
   -    {
   -      // CRC-32 is defined in terms of bit operations; only the zip checksum may use them
   -      // (docs/config-changes/0013-bitwise-in-crc32.md).
   -      "files": ["src/domain/xlsx/crc32.ts"],
   -      "rules": { "eslint/no-bitwise": "off" }
   -    },
   ```

2. `AGENTS.md`, data rules: drop the Excel matrix, which the site no longer offers.

   ```diff
   -- The database is the source of truth. The Excel matrix and the site are views of it. Never
   -  hand-edit derived files; change the source and regenerate.
   +- The database is the source of truth. The site is a view of it. Never hand-edit derived files;
   +  change the source and regenerate.
   ```

3. `scripts/test-secret-scan.sh`: add test samples for the commit secret scan's `secret_name` rule
   (approved with the corrections form's bindings in proposal 0014, and already on main since PR
   #33, but never tested). Two lines must pass: Secrets Store bindings that name upper-case secrets
   such as `MISSIONS_MAP_PROD_RESEND_API_KEY`. Four lines must still be blocked, so each way of
   widening the rule by mistake fails a test: a value with lower-case letters (from the first
   letter, and after an upper-case first letter), an AWS-shaped key with no underscore, and a
   binding line that also carries a real key in another field. `scripts/scan-secrets.sh` itself is
   not changed. A known gap stays as approved: an upper-case value that contains an underscore
   (`ABCDEF0123456789_X`) is dropped like a name. Tightening that (only names starting
   `MISSIONS_MAP_`, or vendor patterns first) would be its own proposal.

## Why

- The lint override is dead configuration. If a file at that path ever came back, it would get
  bitwise operators without anyone deciding it again.
- AGENTS.md is read by every agent. Naming a view that no longer exists invites an agent to build
  or update it.
- The `secret_name` rule loosens the secret scan. A test pins it to exactly what Xavier approved
  (upper-case names only, and the rest of the line still scanned), so a later edit that widens it
  by mistake fails the local CI.

## Before and after

|              | Before (current)                                                                                                     | After (proposed)                                                                                                     |
| ------------ | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| What it does | Lint exempts a deleted file from `no-bitwise`; AGENTS.md names the Excel matrix; the `secret_name` rule has no test. | No exemption; AGENTS.md names only the site; the scan test proves the rule lets names through and still blocks keys. |
| What we gain |                                                                                                                      | No dead exemption; accurate agent rules; the scan's one loosening is pinned by tests.                                |
| What we lose | Nothing.                                                                                                             | Nothing: no existing file uses the override, and the tests add about a second to the local CI.                       |

## Verdict

**Strictly better**: every change removes a stale statement or adds a check. Nothing that passes
today fails afterwards, and nothing that is blocked today passes afterwards.

## Alternatives considered

- Leave the override in case the spreadsheet comes back: a returning spreadsheet should bring its
  own proposal, as 0013 did, so the decision is made again with the code in view.
- Reword AGENTS.md to name `seed/seed.sql` as a derived file: more accurate, but a wider change
  than removing the stale view; noted as a possible follow-up instead.
