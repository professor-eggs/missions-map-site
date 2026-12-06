# 0018: Rate limit on the corrections form

- Status: approved by Xavier on 2026-12-06, in writing in the project thread ("Approve limit, deploy both" on the decision card)
- Files: `wrangler.jsonc`
- Requested by: Xavier (polish list item 3, 2026-12-06), project thread "Harden the corrections form"

## The change

Add a Workers rate limit binding to the production Worker:

```jsonc
"ratelimits": [
  {
    "name": "CORRECTIONS_LIMIT",
    "namespace_id": "1801",
    "simple": { "limit": 5, "period": 60 },
  },
],
```

`POST /api/corrections` asks it once a post has passed the free checks (same site, JSON, the
fields are fine) and before it spends anything: a visitor over the limit gets `429` with
`Retry-After: 60` before the Worker calls Turnstile, reads the database or calls Resend. Posts
refused for free are never counted, so another website cannot use up an office's allowance by
making its visitors' browsers post junk.

The visitor is counted by address (`CF-Connecting-IP`): an IPv4 address on its own, an IPv6
visitor by its /64 network (one person usually holds a whole /64 and could otherwise take a new
address for every send), and visitors with no address share one key. If the limit cannot be
read, the post goes through and the failure is logged: Turnstile still guards the form, and a
broken limiter should not close it. The form then says: "Too many corrections were sent from here in the last minute.
Please wait a minute, then send again." Nothing else in the config changes.

## Why

The form is public. Turnstile stops bots, but a person (or a solver service) who passes it can
still send many emails in a row, and each one costs a Turnstile check, a database read for a
map location, and a Resend email against the account's sending quota. A limit per visitor
caps that cheaply, at the edge, before any of those run.

## Before and after

|              | Before (current)                                        | After (proposed)                                                                                                                          |
| ------------ | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| What it does | Any visitor who passes Turnstile can send without limit | At most about 5 sends a minute per visitor address, per Cloudflare location                                                               |
| What we gain | Nothing to configure                                    | A cap on email floods and on Resend, Turnstile and D1 use from one source                                                                 |
| What we lose | Nothing                                                 | People sharing one address (an office, a ministry, a mobile carrier) share 5 a minute; a 6th send in that minute is refused and must wait |

## Verdict

- **Conditional**: better whenever someone sends more than a few corrections a minute from
  one address, which only abuse or a whole office sending at once would do. Worse only in that
  second case, where a person waits up to a minute. Real correction traffic is a handful a
  week, so this project is in the first case.

Limits of the tool, stated plainly (from Cloudflare's docs): the count is approximate and kept
separately in each Cloudflare location, so it is a brake, not an exact ceiling; the period can
only be 10 or 60 seconds; Cloudflare advises against keying on addresses because many people can
share one, which is the trade-off above. It needs Wrangler 4.36 or later (the repo pins
4.169). The `namespace_id` must be a number unique to this limit in the Cloudflare account;
1801 is not used by anything in this repo. The number 0017 is taken by the open housekeeping
proposal (PR 38), so this one is 0018. The `Retry-After` value and the form's "wait a minute"
text follow the 60-second period, and change with it. Cloudflare's docs list no separate charge for it.

## Alternatives considered

- **No limit (Turnstile only)**: what we have now. Leaves email floods from a person who passes
  the check.
- **10-second period** (e.g. 2 per 10 s): reacts faster but lets through up to 12 a minute, and
  a person who sends two quick corrections then fixes a typo would hit it.
- **Higher limit (e.g. 20 a minute)**: fewer false refusals for shared addresses, but four
  times the flood an abuser can send.
- **A Cloudflare WAF rate limiting rule on the zone**: works without code, but lives in the
  dashboard, outside the repo and outside review, so a fork would not get it.
- **A Durable Object counter**: exact and global, but adds a new kind of resource, its own
  config and cost, for traffic this small.
