# 0002: Solid 2 agent tooling (shipped skills, Solid lint rules, diagnostics in tests)

- Status: approved by Xavier on 2026-12-01. The Solid-specific parts (skill links, `eslint-plugin-solid`, `@solidjs/diagnostics`) land with the app scaffold, because there is no Solid code to check yet.
- Files: `.oxlintrc.json`, `.claude/settings.json`, `scripts/link-solid-skills.sh` (new), `scripts/verify-config-changes.sh`, `vitest.config.ts`, `package.scripts.json`, `AGENTS.md`
- Requested by: guardrails thread. Xavier chose Solid 2 on 2026-11-30 ("if we run into really big issues, we can always switch to Svelte") and asked for supporting tools around the ecosystem rather than relying on what agents already know.

## The change

1. **Skills that match the installed version.** Solid 2 ships its agent skills inside its npm packages (checked in the 2.0.4 tarballs):
   - `solid-js/skills/solid-2.0` (primer)
   - `solid-js/skills/solid-2.0-cheatsheet`
   - `solid-js/skills/reactivity-diagnostics`
   - `@solidjs/diagnostics/skills/agent-loops`

   A new `scripts/link-solid-skills.sh` symlinks each one into `.claude/skills/` after `npm ci`, run from the existing SessionStart hook. The links are git-ignored, so the skills always match `package-lock.json`.

2. **Solid lint rules inside Oxlint.** Load `eslint-plugin-solid@0.20.1` through Oxlint's `jsPlugins` and turn on its `v2-strict` config at `error`:

   ```json
   // .oxlintrc.json (added)
   "jsPlugins": ["eslint-plugin-solid"],
   "rules": { "solid/...": "error" }   // every rule in configs/v2-strict, listed explicitly
   ```

3. **Reactivity checks in tests.** Add `@solidjs/diagnostics@2.0.4` and register its Vitest matchers in `vitest.config.ts`. Every component test then ends with `expectNoDiagnostics()`, and hot paths such as the matrix and the map get an `expectRerunBudget()`. Turn on `diagnostics: true` in `@solidjs/vite-plugin` for dev builds only.

4. **Approval prompts for the new files.** Add `scripts/link-solid-skills.sh` to the watched pattern and the `ask` list. It already matches `scripts/**`, so only the ask list changes.

5. **One new AGENTS.md rule.** "Read the `solid-2.0` skill before writing Solid code, and check any unfamiliar API against `node_modules/solid-js/CHEATSHEET.md`. Never use Solid 1.x or React patterns. A component test must assert no diagnostics."

## Why

Agents mostly learned Solid 1.x, and 2.0 removed or renamed many of its APIs (`createResource`, `batch` and others). Without tooling, agents will keep writing 1.x code that looks plausible. Solid 2's answer is skills that are pinned to the installed version, a generated catalogue of diagnostic codes (`solid-js/diagnostics.json`), and a test harness that catches reactivity bugs at run time. Solid has no MCP server and no autofixer, so lint rules and diagnostics in tests have to do that job.

## Before and after

|              | Before (current)                                                         | After (proposed)                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What it does | Oxlint checks TSX as plain JSX. Nothing knows Solid's rules.             | Solid's own skills load when relevant. Solid lint rules run on every edit through the existing hook. Tests fail on reactivity misuse.                                 |
| What we gain | Nothing extra to install                                                 | 1.x and React habits (destructured props, untracked reads, writes inside effects) are caught at edit time or test time, not at review. Docs always match the version. |
| What we lose | Solid mistakes reach review, or slip through because the code still runs | A JS plugin makes Oxlint somewhat slower (still well under ESLint). Oxlint's `jsPlugins` support is newer than its built-in rules. Two more pinned packages to bump.  |

## Verdict

**Strictly better** now that Solid is the framework. Each gain is new coverage, and each cost is a small amount of speed or one more pinned package. No existing check is weakened. The one risk is `jsPlugins` maturity. If a Solid rule misbehaves under Oxlint, the fallback is a separate ESLint pass that runs only `eslint-plugin-solid` on `.tsx` files, and that would get its own proposal.

## Alternatives considered

- **Copy the skills into the repo at a pinned commit.** They are reviewable in git, but they drift from the installed `solid-js` version as soon as we bump it. Symlinking from `node_modules` keeps them in step with the lockfile, and the lockfile is already reviewed.
- **ESLint just for Solid.** That means a second linter, slower runs, and two configs to keep in step. Kept only as the fallback above.
- **Rely on review.** Rejected, because review should be about design and logic, not about syntax a tool can catch.

## UI SDK (shadcn) agent bridge

This needs no config change, so it is not part of this proposal. `@ui-sdk/solid@0.1.0-beta.20` provides the agent entry point (`@ui-sdk/solid/agent`). Its `registerTools` exposes the bridge through WebMCP (`document.modelContext`). The first build task is a small spike proving that this works on Solid, because the UI SDK's WebMCP examples are React-only. Adding the dependency follows the usual new-dependency section of the PR template.

## Superseded

An earlier draft of this proposal covered the SvelteKit tooling: the Svelte MCP server, an autofixer hook and vendored skills. Its summary is in the proposal doc's framework section, in case we switch back to Svelte.
