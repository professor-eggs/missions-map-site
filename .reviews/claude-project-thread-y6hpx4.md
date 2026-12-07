Reviewed-Commit: d203309e87e4fe0e7fc7ee0e4702c259c77d3fa8
Verdict: pass
Rounds: 9
Risk: high (config change under proposal 0020 and production data; waits for Xavier before merge)
Reviewers: correctness, data-integrity, architecture, accessibility-security (opus)

Range: eee84ef..HEAD (the import commit eee84ef is the old repository's main 23102e9 with
private files left out; it was reviewed for private material in every round).

Rounds 4 to 9 went past the three-round limit with Xavier's approval on each round.

## Final verdicts (quoted verbatim from each reviewer)

- correctness: VERDICT: pass
- data-integrity: VERDICT: pass
- architecture: VERDICT: pass
- accessibility-security: VERDICT: pass

## Fixed in earlier rounds (summary)

- The export's link filter started as a deny-list and reviewers kept finding links that slipped
  through (Google host variants, short links, file-sharing hosts, wrapped and encoded links,
  credentials in URLs). It now fails closed: only http(s) links that pass every check are
  published, and Maps evidence is rebuilt from the record's own place id.
- Private text outside data/ (docs, comments, history) removed; the branch history was rebuilt so
  no commit holds it.
- Missions with no public source stop the export; claims with no public evidence are left out and
  reported; claim dates take the latest check across all evidence.
- The export reports dropped fields, names a file with invalid JSON, refuses a source equal to the
  target, writes every file before deleting any, and deletes only files it publishes.

## Round 9 minor findings (deferred to follow-up, not blocking)

- private-link.ts: a decoded path containing // is treated as a wrapped link (fails safe; the
  error names the mission, not the link).
- seed/rejected.ts claimCheckedAt: a claim's own checked_at is not compared with its evidence
  dates (no claim has its own date today).
- public-data-command.ts: the export only checks data/missions exists, so a partial checkout can
  delete fixed public files; it also writes compact JSON that needs npm run format.
- data/flags/SOURCE.md exists in both repositories.
- repository-text.test.ts skips the whole cli/public-data folder, not only the pattern files.
- The private repository names are listed three times (implementation and two tests).

## Rejected

- "0020 lists .claude/skills/adversarial-review/SKILL.md but it is not in the diff": it is
  (git diff --stat eee84ef..HEAD shows it, one line changed).
- "0020 is still proposed": correct and intended; the PR is high risk and waits for Xavier.
