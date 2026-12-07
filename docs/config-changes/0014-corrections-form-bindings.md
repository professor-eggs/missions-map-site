# 0014: Give the Worker what the corrections form needs, and let the secret scan read Secrets Store names

- Status: proposed
- Files: `wrangler.jsonc`, `scripts/scan-secrets.sh`
- Requested by: agent session building the corrections page (launch item 2); the scanner change is
  Xavier's choice of 2026-12-04 ("Teach the scan secret_name lines")

## The change

### 1. The Worker's settings

Add two plain variables and two Secrets Store bindings to `wrangler.jsonc`, so the Worker can
check the form's Turnstile token and email the correction through Resend.

```diff
+  "vars": {
+    "CORRECTIONS_TO": "corrections@mangobyte.dev",
+    "CORRECTIONS_FROM": "Missions map corrections <corrections@mangobyte.dev>",
+  },
+  "secrets_store_secrets": [
+    { "binding": "RESEND_API_KEY", "store_id": "0f141374d3d847b0a745c3bbf32649d4",
+      "secret_name": "MISSIONS_MAP_PROD_RESEND_API_KEY" },
+    { "binding": "TURNSTILE_SECRET_KEY", "store_id": "0f141374d3d847b0a745c3bbf32649d4",
+      "secret_name": "MISSIONS_MAP_PROD_TURNSTILE_SECRET_KEY" },
+  ],
```

No routing changes: `/api/corrections` is already covered by `run_worker_first: ["/api", "/api/*"]`.
The sender's name is neutral on purpose, so the email never reads as coming from CARICOM.

The code that reads these: [`src/server/worker.ts`](../../src/server/worker.ts) (bindings to
the handler), [`src/server/corrections.ts`](../../src/server/corrections.ts) (Turnstile and
Resend calls), and the site key in [`src/ui/turnstile.ts`](../../src/ui/turnstile.ts).

### 2. The commit secret scan

`scripts/scan-secrets.sh` flags any `secret…": "<16+ characters>"`, so the binding lines above
(`"secret_name": "MISSIONS_MAP_PROD_RESEND_API_KEY"`) look like secrets to it, though they are
only the names of secrets kept in Cloudflare. The scan now drops exactly that pair, a
`"secret_name"` key with an upper-case, underscore-separated value, before it checks a line. The
rest of the line is still checked, and a lower-case or mixed value is still flagged.

```diff
 added=$(grep -E '^\+' <<<"$diff" | grep -vE '^\+\+\+ ' || true)
+added=$(sed -E 's/"secret_name"[[:space:]]*:[[:space:]]*"[A-Z][A-Z0-9]*(_[A-Z0-9]+)+"//g' <<<"$added")
```

## Local runs, CI and forks

- Local `vite dev` and the tests never reach the bindings: the server tests pass stand-ins, and
  the preview Worker serves assets only, so its form cannot send.
- Local CI (act) runs the same tests; nothing in it needs the secrets.
- On any host other than mangobyte.dev the form uses Cloudflare's always-passing test site key,
  and the production Turnstile secret refuses test tokens, so nothing is sent from there.
- A fork changes: the store id and the two secret names here, `CORRECTIONS_TO` and
  `CORRECTIONS_FROM` (a sender on a domain it has verified with Resend), `SITE_KEY` and
  `SITE_DOMAIN` in `src/ui/turnstile.ts`, and `GITHUB_ISSUE` in `src/ui/correction-form.tsx`.

## Why

The corrections page's form posts to `POST /api/corrections`. The Worker must verify the Turnstile
token with Cloudflare (needs the Turnstile secret) and send the email with Resend (needs the
Resend key). Xavier chose the address (corrections@mangobyte.dev) and put both secrets in the
account's Secrets Store on 2026-12-04; the Worker reads them through these bindings, so no
secret is ever in the repository or in a `wrangler secret`.

## Before and after

|              | Before (current)                           | After (proposed)                                                                                                                                             |
| ------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| What it does | The Worker answers `/api/atlas` only.      | It also answers `/api/corrections`, reading two secrets from the Secrets Store.                                                                              |
| What we gain | Nothing to set up for a fork.              | Corrections reach Xavier by email, with a spam check, and the secrets stay out of git.                                                                       |
| What we lose | No way to send a correction from the site. | A deploy now needs the two named secrets to exist in the store, or it fails. A fork must create its own store secrets and change the store id and addresses. |

The scanner change is needed for the first part to be committed at all: the alternative,
splitting each binding over several lines so the regex misses it, would be working around the
hook. Teaching the scan the one shape that is safe keeps every other check as it was.

## Verdict

**Conditional**: better for this project, which wants the form at launch and already has the
secrets in the store. Worse for a fork until it sets up its own store, Resend sender and
Turnstile widget; the Alchemy work (after launch) is the place to make that one step.

The scanner change is **better in some cases**: better for every commit that names a Secrets
Store secret, since it stops that false alarm and changes nothing else.
The only thing it lets through is an upper-case name with underscores under the key
`secret_name`; worse only in the one case where a real secret is written in that exact place
and shape, which the scan would then miss.

## Alternatives considered

- `wrangler secret put` per Worker: works, but it keeps the secrets in two places now that
  Xavier is moving everything to the Secrets Store.
- Hard-coding the addresses in code instead of `vars`: hides a deploy setting in source and
  makes a fork edit code to change where mail goes.
- A third-party form service: sends visitor data to another company and adds a dependency.
