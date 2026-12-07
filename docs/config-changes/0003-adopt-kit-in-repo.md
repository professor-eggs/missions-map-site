# 0003: Adopting the baseline kit in the existing repository

- Status: approved by Xavier on 2026-12-01
- Files: `vitest.config.ts` (new), `.prettierignore` (new), `package.json` scripts
- Requested by: guardrails thread, 2026-12-01

## The change

Small additions needed to run 0001 and 0002 on the repository as it is today, before the app exists:

1. `vitest.config.ts`: limits tests to `cli/**/*.test.ts` for now and sets `testTimeout` once, as
   0001 already planned (so no test needs a literal timeout). It is also the first file the root
   `tsconfig.json` can check, which otherwise fails with "No inputs were found" until `src/` exists.
2. `.prettierignore`: excludes `data/caricom-diplomatic-scan.md` from Oxfmt. It is the verbatim
   source document and must stay exactly as received. Nothing else is excluded.
3. `package.json`: `seed:*` and `db:*` now run through the project CLI (`node cli/main.ts`), and
   `check` also runs `seed:check`.

## Why

The seed builder (`scripts/build-seed.mjs`) failed the strictest lint, so it was ported to typed
TypeScript in `cli/seed/` rather than excluded. The port writes a byte-identical `seed/seed.sql`
(only the header comment changed) and a test now proves that on every run.

## Before and after

|              | Before (current)                                                                  | After (proposed)                                     |
| ------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------- |
| What it does | 0001 as written cannot run: no TS inputs, no tests, the scan would be reformatted | Every check runs green on the current repository     |
| What we gain | Nothing                                                                           | Local CI works today; the verbatim scan is protected |
| What we lose | Nothing                                                                           | One file is skipped by the formatter                 |

## Verdict

**Strictly better.** The only exclusion protects a document that must not change; it hides no code.

## Notes for a later proposal (no change requested)

Writing the CLI under the strictest rules surfaced three rule combinations that cost readability:

- `eslint/no-duplicate-imports` plus `import/consistent-type-specifier-style: prefer-top-level`
  means a file cannot import a value and a type from the same module. Workaround used: types live
  in their own `types.ts`.
- `typescript/return-await`, `eslint/require-await` and `typescript/promise-function-async` together
  forbid a function that just forwards a promise; it must await into a variable first.
- `eslint/no-undefined` and `unicorn/no-null` rule out `undefined` and null assignments, so the seed
  builder marks SQL NULL with a `NONE` symbol. Comparing against `null` is still allowed.

If these keep costing readability in the app, a proposal can relax one rule in each pair.
