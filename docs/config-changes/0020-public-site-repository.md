# 0020: Move the site to a public repository and keep the research data private

- Status: approved by Xavier on 2026-12-07 (setup chosen on 2026-12-06 on the decision card "Fresh public repo,
  this one private"; files approved on the decision card "Approve and merge both")
- Files: `AGENTS.md`, `.claude/skills/adversarial-review/SKILL.md`, `.prettierignore` (deleted)
- Requested by: agent session "Add analytics and footer source link"

## The change

1. `AGENTS.md`, data rules: a new rule says the research data lives in the private repository
   `professor-eggs/missions-map-data`, that `data/` here is its public copy written by
   `node cli/main.ts data export <data-checkout>`, that data is edited there and never in `data/`
   here, and that notes, Google listing text and links to private documents never enter this
   repository. It also says a new data file stays private until it is added, with the fields it
   may publish, to `cli/public-data/redact.ts` (the export stops on an unknown file), and that
   `data/LICENSE.md` and `data/flags/SOURCE.md` are kept in this repository. The first data
   rule now names the private data repository as the source of truth, with `data/`, the
   database and the site as views of it. A new rule says to read `DECISIONS.md` and the record's
   notes in the data repository before changing data or answering a suggested correction, and
   to record new data decisions there in full. The open-questions rule now points to `data/OPEN_QUESTIONS.md` in the data repository.
2. `.claude/skills/adversarial-review/SKILL.md`: the pre-merge example reads pull requests from
   `professor-eggs/missions-map-site` instead of `professor-eggs/missions-map`.
3. `.prettierignore` is deleted. Its only entry kept the formatter off the original scan
   (`data/caricom-diplomatic-scan.md`), which stays in the private data repository.

No hook, lint rule, wrangler setting or secret changes. The repository starts from main of the
old repository (all config proposals 0001 to 0019 carried over as approved), without the review
records, the original scan or the open-questions file.

## Why

The old repository held the research behind the data: Google listing text in notes, review
notes and the link to a private spreadsheet. Xavier wanted the code public and
that research private, so the old repository was made private and two new ones were created. The
rules must tell agents where the data is edited, or an agent will edit the public copy and the
next export will silently undo it.

## Before and after

|              | Before (current)                                    | After (proposed)                                                                 |
| ------------ | --------------------------------------------------- | -------------------------------------------------------------------------------- |
| What it does | One repository holds code, data and research notes. | Public site repository with a redacted copy of the data; research stays private. |
| What we gain |                                                     | Public source and data under MIT and CC BY 4.0 without leaking private research. |
| What we lose |                                                     | A data change takes two steps (edit in the data repository, export here).        |

## Verdict

**Conditional**: better whenever the code or data is public, which Xavier wants; worse only in the
extra export step for each data change. This project is in the first case.

## Alternatives considered

- Keep one public repository and strip the research from it: git history still holds it, and
  rewriting history on a published repository is hard to undo and does not reach clones.
- Keep one private repository: the site's "source code" link and the GitHub correction issues
  would stay unreachable for the public.
