# 0015: Serve the production Worker on caricom-missions-map.mangobyte.dev

- Status: proposed
- Files: `wrangler.jsonc`
- Requested by: agent session preparing the launch (Xavier asked to launch on 2026-12-04)

## The change

Add a custom domain route to `wrangler.jsonc`, so `wrangler deploy` attaches the site's approved
address to the production Worker and creates its DNS record on the mangobyte.dev zone.

```diff
+  "routes": [{ "pattern": "caricom-missions-map.mangobyte.dev", "custom_domain": true }],
```

## Why

The approved site address is caricom-missions-map.mangobyte.dev (site spec, 2026-12-01). The
production Worker `missions-map` has never been deployed; only the preview Worker exists. The
corrections form only works on mangobyte.dev, because the Turnstile widget is valid there and the
Worker checks the token's host name.

## Before and after

|              | Before (current)                          | After (proposed)                                                       |
| ------------ | ----------------------------------------- | ---------------------------------------------------------------------- |
| What it does | A deploy would serve only on workers.dev. | A deploy serves the site on its own address, with its DNS record made. |
| What we gain | Nothing to set up for a fork.             | The address lives in the repo, so a deploy cannot drop it.             |
| What we lose | No public address.                        | A fork must change or remove this line before its first deploy.        |

## Verdict

**Conditional**: better for this project, which launches on this address. Worse for a fork,
which must edit the line; the Alchemy work after launch is where per-fork settings will live.

## Alternatives considered

- Attaching the domain by hand in the dashboard: works, but the setting is then outside the repo
  and a later deploy from config could warn about or drop it.
- A zone route (`caricom-missions-map.mangobyte.dev/*`) with a hand-made DNS record: two steps
  where one does both.
