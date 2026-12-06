# 0001: Baseline tooling

- Status: approved by Xavier on 2026-12-01
- Files: all watched config files
- Requested by: guardrails thread, 2026-11-30

## The change

Introduce Oxlint (every category including nursery, type-aware, type-check), Oxfmt, strict
TypeScript 7, Knip, Vitest, Lefthook hooks, local CI through act, the config-change check and the
adversarial-review gate.

## Why

No tooling exists yet. Agents need rails from the first commit. GitHub Actions minutes are not
available, so all CI runs locally in Claude Code on the web.

## Before and after

|              | Before                         | After                                                                                                |
| ------------ | ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| What it does | Nothing enforced               | Every commit is formatted and linted; every push runs the full pipeline and requires a passed review |
| What we gain | Speed of the first few commits | Consistent, typed, reviewed code from day one                                                        |
| What we lose | Nothing yet                    | 1 to 2 minutes per push; some rules force more verbose code                                          |

## Verdict

Conditional: slower to start, better as soon as there is more than one agent session or more than a few hundred lines.

## Alternatives considered

ESLint with typescript-eslint (cannot type-check TypeScript 7 yet), Biome (approximate type inference), GitHub Actions (no minutes left).
