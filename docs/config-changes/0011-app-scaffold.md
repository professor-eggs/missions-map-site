# 0011: App scaffold (Solid 2 on Vite, served by a Cloudflare Worker)

- Status: approved by Xavier, 2026-12-02
- Files: `tsconfig.json`, `src/server/tsconfig.json` (new), `vitest.config.ts`, `knip.json`,
  `.oxlintrc.json`, `wrangler.jsonc`, `.gitignore`, `package.json` (scripts),
  `scripts/link-solid-skills.sh` (new), `vite.config.ts` (new: the Solid and Cloudflare Vite
  plugins and the `@/` paths; the config-change check does not match `vite.config.*` yet, which a
  later proposal should fix)
- Requested by: the "Build the missions map site" thread, 2026-12-02. Carries out the parts of
  proposal 0002 (Solid 2 agent tooling, approved 2026-12-01) that were held for the scaffold.

## The change

The repository gets a front end and a Worker. Today it only holds data, the seed CLI and the rails.

1. **TypeScript.** `tsconfig.json` adds `"jsx": "preserve"`, `"jsxImportSource": "@solidjs/web"`
   (the Solid 2 setting; Solid 1 used `solid-js`) and `"types": ["vite/client"]`, and leaves out
   `src/server`. A new `src/server/tsconfig.json` extends it for the Worker (it lives beside the Worker so type-aware lint finds it): no DOM types, and the
   Workers runtime and binding types that `wrangler types` generates. `npm run typecheck` runs
   both, plus the CLI's.
2. **Lint (from proposal 0002).** `.oxlintrc.json` loads `eslint-plugin-solid` through
   `jsPlugins` and turns on every rule of its `v2-strict` set at `error`, plus
   `no-react-deps`, `no-array-handlers` and `action-yield-after-await`, which `v2-strict` leaves
   off. `prefer-classlist`, `prefer-show` and `no-proxy-apis` stay off: `prefer-classlist`
   contradicts `prefer-structured-class` (Solid 2 removed `classList`), and the other two are
   Solid 1 advice. One override lets `src/server/worker.ts` default-export, because the Workers
   runtime loads a Worker from its default export.
3. **Tests (from proposal 0002).** `vitest.config.ts` adds the Solid plugin and splits tests into
   two projects: `node` for `.ts` tests (as today) and `dom` for component tests (`.tsx`) in
   jsdom, with `@solidjs/diagnostics/vitest` loaded so component tests can assert no
   reactivity diagnostics.
4. **Unused-code check.** `knip.json` also scans `.tsx`. Knip finds the app and Worker entries
   itself from `index.html` and `wrangler.jsonc`.
5. **Worker.** `wrangler.jsonc` adds `"main": "src/server/worker.ts"` and an `assets` block:
   the built site is served as static files, any unknown path gets `index.html`
   (`not_found_handling: "single-page-application"`, so `/city/london` works on reload), and
   only `/api` and `/api/*` run the Worker first. The Worker answers GET and HEAD only. No custom domain yet; that comes with the deploy PR and
   its own proposal.
6. **Scripts.** `package.json` gets `dev` (`vite`), `build` (`vite build`, replacing the
   placeholder `echo`), `preview`, `types` (`wrangler types`) and `typecheck` as in point 1.
   The Worker's lint and type-check need the generated `worker-configuration.d.ts`, so
   `prepare` and `check` run `types` first (once); a fresh clone then lints cleanly. `prepare`
   also runs `scripts/link-solid-skills.sh`, which links an explicit list of Solid's own agent
   skills from `node_modules` into `.claude/skills/` (git-ignored, the same names), so they
   always match the installed version (0002). A listed skill that goes missing fails the
   install; a new one is not linked until someone adds it to the list.
7. **Ignore.** `.gitignore` adds `dist/`, the generated `worker-configuration.d.ts` and the
   linked skills.

New dependencies, all pinned exactly: `solid-js` and `@solidjs/web` 2.0.4 (the framework),
`vite` 8.4.0 and `@solidjs/vite-plugin` 3.0.1 (build), `@cloudflare/vite-plugin` 1.70.2 (builds
the Worker and runs it in `vite dev` on the real Workers runtime, with local D1),
`@solidjs/diagnostics` 2.0.4 and `eslint-plugin-solid` 0.20.1 (0002), `jsdom` 31.0.1 (DOM for
component tests). The map PRs add `d3-geo`, `d3-zoom`, `d3-selection` and `topojson-client`.

## Why

Nothing can be built until the app exists. Each setting above is the smallest one that makes a
Solid 2 app build, lint at the current strictness, test and run as a Cloudflare Worker.

The spike behind this proposal checked each part: `vite build` writes the site and the Worker;
`tsc` passes on both configs; the Solid lint rules fire on destructured props, one-argument
`createEffect` and `classList`; a component test runs in jsdom. happy-dom was tried first and
failed on Solid's text updates, so jsdom it is.

## Before and after

|              | Before (current)                                   | After (proposed)                                                                                                                                         |
| ------------ | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What it does | Data, seed CLI and rails only. `build` is a no-op. | A Solid 2 site and a Worker build, lint, type-check and test. The Worker serves the site and a health endpoint; D1 endpoints arrive with the data layer. |
| What we gain | Nothing to maintain                                | The site can be built. Solid mistakes are caught at edit and test time. The Worker gets its own runtime types, so browser-only APIs cannot slip in.      |
| What we lose | n/a                                                | Eight more pinned packages to keep current. Lint is a little slower with a JS plugin. One more tsconfig to keep in step.                                 |

## Verdict

**Strictly better.** No existing check is relaxed: every current rule still applies to the new
`.ts` and `.tsx` files, and the one override (the Worker's default export) is required by the
runtime, not a convenience. The rest adds coverage.

## Alternatives considered

- **SolidStart (full-stack framework) instead of Vite plus a plain Worker.** It brings server
  rendering and file routes, but more moving parts and a less settled Solid 2 story. The site is
  a single tool over a small read-only API, so a static site plus a small Worker is simpler to
  read and to review. Server rendering can be added later if search indexing needs it.
- **Cloudflare Pages instead of a Worker with static assets.** Cloudflare now steers new projects
  to Workers, and a Worker keeps the API and the site in one deploy.
- **One tsconfig for both browser and Worker.** Simpler, but then browser APIs type-check inside
  the Worker and fail only at run time.
- **happy-dom for component tests.** Faster, but it broke on Solid's text node updates in the spike.
