# 0021: Store corrections in the database instead of emailing them

- Status: approved by Xavier on 2026-12-08, in writing in the project thread ("Let's store the
  feedback in the DB so you can read it. There's no need to use resend for this. Remove resend
  completely. Can you also remove the resend key from CF?")
- Files: `wrangler.jsonc`, `scripts/scan-secrets.sh`, `scripts/test-secret-scan.sh`
- Requested by: Xavier, project thread "Store form corrections in the database"

## The change

The corrections form stops emailing corrections through Resend and stores each one in a new
private `corrections` table in the production database instead (`migrations/0005_corrections.sql`).
In `wrangler.jsonc`:

- remove the `vars` block (`CORRECTIONS_TO`, `CORRECTIONS_FROM`), which only told Resend where to
  send and from which address;
- remove the `RESEND_API_KEY` Secrets Store binding (`MISSIONS_MAP_PROD_RESEND_API_KEY`).

The Turnstile secret binding, the rate limit and the `DB` binding stay as they are; the Worker
already has the database, so no new binding is needed. In the two secret-scan scripts only the
example secret name in a comment and in two test lines changes, from the Resend key's name to the
Turnstile key's name, so no script mentions Resend; the scan's rules are unchanged.

Once production runs without the binding, the Resend keys are deleted from the Secrets Store
(`MISSIONS_MAP_PROD_RESEND_API_KEY`, and `MISSIONS_MAP_PREVIEW_RESEND_API_KEY`, which nothing
binds).

## Why

Email delivery could not be checked from an agent session, and corrections are easier to work
through as rows: `node cli/main.ts db corrections --remote` lists them. Xavier asked for Resend to
go completely.

## Before and after

|              | Before (current)                                                                 | After (proposed)                                                                                  |
| ------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| What it does | Each accepted correction is emailed to cmm-corrections@mangobyte.dev via Resend. | Each accepted correction becomes a row in the private `corrections` table, status `new`.          |
| What we gain | Corrections arrive in an inbox without anyone looking.                           | Agents and maintainers can read them; no third-party service or API key; one secret fewer.        |
| What we lose | Nothing new.                                                                     | No push notification: someone has to list the table. Rows live only in D1 (Cloudflare's backups). |

## Verdict

**Conditional**: better when corrections are read by agents or in batches, which is how this
project works; worse if someone wants to be told the moment one arrives. Xavier chose the table.

## Alternatives considered

- Keep Resend and also store: keeps a third-party key and a sending domain for no current need.
- Resend webhooks into the Worker: Resend's events carry no message body, and still need the key.
