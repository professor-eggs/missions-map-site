# 0019: Put the static preview in the repo and lock production to its domain

- Status: approved by Xavier on 2026-12-06 (setup chosen on the decision card "Static preview
  file in repo"; files approved on the card "Approve both config proposals in PR 38", 19:31 UTC)
- Files: `wrangler.jsonc`, `wrangler.preview.jsonc` (new), `scripts/deploy-preview.sh` (new),
  `scripts/verify-config-changes.sh`, `scripts/test-config-gate.sh`
- Requested by: agent session "Tidy secrets and guardrails", from the post-launch review

## The change

1. `wrangler.jsonc` (production) gains two lines: `"workers_dev": false` and
   `"preview_urls": false`. Production then answers only on caricom-missions-map.mangobyte.dev.
2. A new `wrangler.preview.jsonc` describes the preview Worker `missions-map-preview`: static
   files only, from `dist/preview`, with no `main`, no database, no secrets and no variables.
3. A new `scripts/deploy-preview.sh` refuses an uncommitted tree or a stale seed, builds the
   site, writes `/api/atlas` with a new CLI command (`node cli/main.ts atlas export <file>`, which
   runs the Worker's own data-layer function on an in-memory database built from the migrations
   and `seed/seed.sql`), gives it the same JSON type and `nosniff` header as production, records
   the commit in `version.txt`, asks search engines not to index the preview, and deploys the
   static folder with the preview config. Unknown `/api/*` paths on the preview fall back to the
   page, as every unknown path does; only `/api/atlas` is a file, and the form's send fails
   visibly there.
4. The config-change gate's pattern `wrangler\.(json|jsonc|toml)` (repository root only) becomes
   `wrangler[^/]*\.(json|jsonc|toml)` at any depth, so the new preview config, and any later one
   anywhere in the tree, also needs a proposal (wrangler takes a config from any path with
   `--config`). `scripts/test-config-gate.sh` gets cases proving both.

## Why

The post-launch review found that `wrangler.jsonc` has no preview and production split, although
proposal 0014 (the corrections form's Secrets Store bindings) says the preview cannot send mail.
That was true only because the preview was deployed by hand from a scratch folder outside the repo
with an assets-only config. Anyone deploying `wrangler.jsonc` under the preview's name would have
given the preview production's secrets and database. Production's workers.dev address and preview
URLs were already off in the Cloudflare dashboard (checked 2026-12-06), but nothing in the repo
kept them off.

## Before and after

|              | Before (current)                                                                                                               | After (proposed)                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What it does | Preview deployed by hand from a folder outside the repo. Production's workers.dev and preview URLs are off only in Cloudflare. | Preview built and deployed by one script from a config in the repo. Production's extra addresses are off in config.                                     |
| What we gain |                                                                                                                                | The preview provably has no secrets or database; any agent can redeploy it the same way; a deploy cannot turn production's workers.dev address back on. |
| What we lose | Nothing.                                                                                                                       | Two more files to keep up. The preview's atlas is a snapshot of the seed, not live data (as it is today).                                               |

The first run of the script uploaded no changed files: it reproduces the preview that was live.

## Verdict

**Conditional**: better whenever the preview is deployed or production is redeployed, which is
every time this setup is used: the preview provably carries no secrets or database, and a deploy
can no longer turn production's extra addresses back on. Worse only in upkeep: two more files to
maintain. The preview's atlas being a seed snapshot is not a loss, because it already was one.

## Alternatives considered

- A `preview` environment inside `wrangler.jsonc`: environments inherit `main` and the asset
  routing, so the preview would run the Worker code with no bindings and need code to cope.
- A full preview with its own database and test keys (so the form can be tried there): more setup
  and a preview Resend key binding; Xavier chose the static preview.
- Only locking down production: leaves the preview's setup outside the repo.
