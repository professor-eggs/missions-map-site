Reviewed-Commit: 4d32f5d3134fe3b10ff224684ffc8ca3e92da3a2
Verdict: pass
Rounds: 2
Risk: high (see AGENTS.md; high waits for Xavier before merge)
Reviewers: correctness, data-integrity, architecture, accessibility-security (opus)

## Final verdicts (quoted verbatim from each reviewer)

- correctness: VERDICT: pass
- data-integrity: VERDICT: pass
- architecture: VERDICT: pass
- accessibility-security: VERDICT: pass

## Findings fixed

- Round 1 (all passed, minors fixed): the listing now uses wrangler --json so a message's line
  breaks stay inside its own string; the listing query is exported and run against the real
  migrations in the seed test (renamed cli/seed-keeps-corrections.test.ts); README says to run the
  remote migration before deploying a Worker that writes to the table; the migration notes that
  map-location rows were matched to a shown mission when stored; a mis-wrapped doc comment.

## Findings rejected, with reasons

- Move the listing SELECT into src/data: the CLI runs on plain Node, which cannot load `@/`
  imports, and lint refuses `../` imports. The seed test runs the SELECT against the real
  migrations, so a renamed column fails there. A runnerImport loader for one SQL string is more
  machinery than it saves.

## Open minors (follow-ups, not in this PR)

- No command marks a correction done, and the listing shows done rows too; decide whether to add
  `db corrections done <id>` with a default filter, or drop the status column.
- Retention: names and messages stay in D1 indefinitely; consider a purge command, a retention
  line in the README, or a short notice on the form that suggestions are stored privately.
- A failed D1 write answers 502; 503 with Retry-After would describe it better.
- No table CHECK ties map-location rows to non-empty ids (the application enforces it).
- Deploy order (migrate before deploy) is documented, not enforced.
- Comment in src/ui/app-corrections.test.tsx:28 still says "mail service".
