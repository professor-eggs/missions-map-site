# Agent rules: missions-map

An independent data and map site showing where countries keep resident diplomatic missions.
It starts with the CARICOM states and the OECS, and will grow to every country. It is not
affiliated with CARICOM. It must read as clean, neutral and official. A wrong dot on the map is
a diplomatic error, so accuracy beats flourish.

Development happens only in Claude Code on the web. Nothing runs on GitHub Actions.

## The rails

- `git commit` runs format, lint, the config-change check and a secret scan (Lefthook).
- `git push` requires a passed adversarial review of the exact code being pushed, committed in
  `.reviews/`, then runs the full pipeline in `.github/workflows/ci.yml` locally through act.
  Pushing to `main` directly is refused; `main` changes only by merging a pull request.
- The review record is an attestation the pushing agent writes. The gate proves the record exists
  and matches the code; only honesty proves the reviewers ran. Writing a record without running
  the reviewers is a serious breach. The record quotes each reviewer's verdict line so Xavier can
  audit it in the PR.
- If a hook fails, fix the cause. Never use `--no-verify`, never add `oxlint-disable`,
  `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `as any`, `as unknown as`,
  `.skip` or `.only`. There are no exceptions for convenience.
- If a rule seems wrong, do not work around it. Propose a config change (below).
- Run `bash scripts/setup-cloud-env.sh` if Docker or act is missing.

## Every pull request

1. `npm run check` passes.
2. Run the `adversarial-review` skill. It starts independent reviewer subagents on the strongest
   model, fixes what they find and repeats until they pass, then writes `.reviews/<branch>.md`.
3. Push. The pre-push hook checks the review record and runs local CI.
4. The PR description includes the review summary from the record and a risk level.
5. Fix rounds: at most three rounds of review and fixes. If reviewers still fail after round 3,
   stop and escalate to Xavier with the open findings.
6. Merging (Xavier's rule, 2026-11-30): after a clean review, merge a **low** or **medium** risk PR
   yourself. A **high** risk PR waits for Xavier's explicit go-ahead in writing.
   - Low: docs, copy, styles, tests, isolated UI with no data or config impact.
   - Medium: new features or refactors inside one layer, new pinned dependencies.
   - High: any change to production data or migrations, deploy or secrets, configs under the
     config-change process, security or permissions, deleting data, or anything hard to undo.
     When unsure, call it high.

## Config changes

Agents write and maintain configs, but every change goes past Xavier first. Write a proposal in
`docs/config-changes/` from `TEMPLATE.md`: the change, why, before versus after, what each option
gains and loses, and whether the new option is strictly better, strictly worse, or better only in
some cases (and which). Wait for approval. The hook rejects config commits without a proposal.

## Architecture

Readable first. Small, explicit modules over clever abstractions. Scale by adding modules, not by
rewriting them.

- `src/domain/`: plain types and pure functions (matrix building, grouping, sorting). No I/O,
  no framework imports. Fully unit tested.
- `src/data/`: database access and validation at the boundary. Rows are parsed with a schema
  into domain types; nothing else touches SQL.
- `src/ui/`: components. They receive domain types and render; no data fetching inside leaf components.
- `src/agent/`: WebMCP tools exposing the same domain functions to browser agents.
- `cli/`: the project CLI (migrations, imports, exports). Node only.
- Dependencies point inward: `ui` and `agent` may import `domain` and `data`; `domain` imports nothing.
- One concept per file, named exports only, kebab-case file names, `@/` imports instead of `../`.
- Prefer duplication over the wrong abstraction. Extract only on the third real repetition.

## Data rules

- The private data repository is the source of truth. `data/` here, the database and the site
  are views of it. Never hand-edit derived files; change the source and regenerate.
- The research data lives in the private repository `professor-eggs/missions-map-data` (Xavier,
  2026-12-06). `data/` here is its public copy, written by `node cli/main.ts data export
  <data-checkout>`: edit the data there, never `data/*.json` here. Notes, Google listing text and
  links to private documents never enter this repository. A new data file stays private until it
  is added to `cli/public-data/redact.ts` with the fields it may publish. `data/LICENSE.md` and
  `data/flags/SOURCE.md` are maintained in this repository.
- Before changing data or answering a suggested correction, read `DECISIONS.md` and the record's
  notes in the data repository: they hold who decided what, when and why. Record a new data
  decision there in full; this repository's README gets only the plain rule.
- Never invent missions, cities, coordinates, organizations or flags. Unknown means null plus an
  entry in `data/OPEN_QUESTIONS.md` in the data repository.
- Missions run from a source state to a host city. Organizations belong to cities. Resident missions only.
- Consulates are stored with `mission_type` consulate or consulate_general but are not displayed yet. Every public view, endpoint and agent tool filters them out until Xavier says otherwise.
- "ALL" in the seed means the 14 independent CARICOM states (no Montserrat). OECS is a source too.
- Identifiers: ISO 3166-1 alpha-3 for states, stable slugs for organizations and cities.
  Coordinates are WGS84 decimal degrees, latitude first in data.
- Official short country names, from the data, never hard-coded.

## Design rules

- Direction (approved 2026-12-01): Security Print (guilloche linework, engraved small caps, sea
  and coral). The approved design and its production notes are in `docs/design/README.md`;
  ask before adding a colour.
- Maps: D3 + TopoJSON on canvas, including the globe. No Google Maps embed or API on the site;
  city cards only link out to Google Maps.
- Frontend: Solid 2. Read the `solid-2.0` skill before writing Solid code.
- Flags come only from the approved source (Wikimedia Commons, verified; record it in `data/flags/SOURCE.md` when flags are added). Never draw, recolour,
  crop or restyle a flag. Every flag shows the country name on hover and focus.
- No generic AI look: no purple gradients, glassmorphism, emoji icons, cards in cards, or
  centred-everything layouts.
- Motion only when it explains something (the map panning to a city), and never when
  `prefers-reduced-motion` is set.
- WCAG 2.2 AA. Every map interaction works by keyboard. Every map and chart has a table alternative.
- Useful skills: `impeccable`, `emil-design-eng`, `web-design-guidelines`,
  `geospatial-and-cartographic-visualization`, `accessibility-and-inclusive-visualization`.

## Scope discipline

- Do the task you were given. Note other improvements in your reply instead of doing them.
- One concern per commit, Conventional Commits (`feat(map): …`, `data: …`, `config: …`).
- A new dependency needs a one-line reason in the PR description.

## Hosting

Cloudflare Workers. Server code must run on the Workers runtime.
