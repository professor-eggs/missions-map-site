# 0016: Corrections form sends to and from cmm-corrections@mangobyte.dev

- Status: approved by Xavier on 2026-12-06, in writing in the project thread: "make the corrections
  email cmm-corrections@mangobyte.dev. no review needed."
- Files: `wrangler.jsonc`
- Requested by: Xavier, project thread "Build the missions map site"

## The change

The Worker's `vars.CORRECTIONS_TO` becomes `cmm-corrections@mangobyte.dev`, and
`vars.CORRECTIONS_FROM` becomes `Missions map corrections <cmm-corrections@mangobyte.dev>`.
Nothing else in the config changes.

## Why

Xavier asked for the corrections address to be cmm-corrections@mangobyte.dev, a per-project
address, so mail for this site is told apart from other mangobyte.dev mail.

## Before and after

|              | Before (current)                           | After (proposed)                               |
| ------------ | ------------------------------------------ | ---------------------------------------------- |
| What it does | Sends corrections to and from corrections@ | Sends corrections to and from cmm-corrections@ |
| What we gain |                                            | A project-specific address                     |
| What we lose | A generic address                          | Nothing, if cmm-corrections@ receives mail     |

## Verdict

- **Conditional**: better once cmm-corrections@mangobyte.dev receives mail (Xavier's forwarding);
  until then, submissions would not reach anyone. The sender must stay on the domain verified in
  Resend (mangobyte.dev), which it does.

## Alternatives considered

- Change only the recipient and keep corrections@ as the sender: works, but two addresses for
  one form is harder to follow, and Xavier asked for the address to change.
