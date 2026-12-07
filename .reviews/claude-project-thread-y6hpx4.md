Reviewed-Commit: 61c5d409bdbab09273662786678da3d148fd6923
Verdict: pass
Rounds: 2
Risk: medium (export and seed tooling in cli/; no data, config or deploy change; the proposal file only records an approval already given)
Reviewers: correctness, data-integrity, architecture, accessibility-security (opus)

Range: 1be8b45..HEAD. Follow-up to PR 1: the round 9 minor findings of that review.

## Final verdicts (quoted verbatim from each reviewer)

- correctness: VERDICT: pass
- data-integrity: VERDICT: pass
- architecture: VERDICT: pass
- accessibility-security: VERDICT: pass

## Fixed in round 1

- architecture (blocking): the list of files every data checkout has was kept by hand in the
  export command; it now comes from redact.ts (expectedPublicFiles), which also requires one
  missions file per source state.
- Errors for a mission with no public source named the full left-out links, which could copy a
  private document address into public text; they now name only each link's host.
- The formatter ran with the target folder's config; it now always uses this repository's
  .oxfmtrc.json, and a formatter failure is reported instead of crashing.
- The unsourced check joined two arrays by index; it now pairs each copy with its original.

## Deferred minors from round 2 (follow-up)

- The list of fixed files in expectedPublicFiles is separate from REDACTORS (could be derived).
- A malformed source-states.json is reported as a "missing" file rather than a broken one.
- The formatter's presence is only found after files are written (no node_modules).
- No test ties the seed's and the export's claim-date rules together (both verified equal on all
  89 real claims).
- A url with no host (mailto:, data:) prints as "a link on ".
- Doc comments: "partial or old" overstates the guard (an old checkout is not caught); one
  over-long, ambiguous line in runPublicExport's comment.
