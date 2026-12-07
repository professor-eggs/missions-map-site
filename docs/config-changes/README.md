# Config changes

Agents write and maintain the tooling configs, but every change is run past Xavier first.

1. Copy `TEMPLATE.md` to `NNNN-<slug>.md` (next free number) and fill in every section.
2. Show Xavier the proposal and wait for approval in the thread before committing.
3. Commit the config change and the proposal together. The pre-commit hook and CI block a
   config change that has no new proposal file.
4. Set `Status: approved by Xavier on <date>` in the proposal.

Watched files: `.oxlintrc.json`, `.oxfmtrc.json`, `tsconfig.json`, `cli/tsconfig.json`,
`knip.json`, `lefthook.yml`, `vitest.config.ts`, `.actrc`, `.github/workflows/*`,
`.claude/settings.json`, `.claude/hooks/*`, `scripts/*.sh`.
