Reviewed-Commit: da787e13178641d2752bc1150e5946e5a64d238a
Verdict: pass
Rounds: 2
Risk: low (see AGENTS.md; isolated UI styles and header measurement, no data or config)
Reviewers: correctness, data-integrity, architecture, accessibility-security (opus)

## Final verdicts (quoted verbatim from each reviewer)

- correctness: VERDICT: pass
- data-integrity: VERDICT: pass
- architecture: VERDICT: pass
- accessibility-security: VERDICT: pass

## Findings fixed

- Round 1 (correctness, accessibility-security, blocking): the folded header's empty box caught taps over the top strip of the map. The folded header now has `pointer-events: none`, with only `.tools` taking taps. Checked on the preview: the map canvas and the Caribbean reset button receive hits in that strip while folded.
- Round 1 (architecture, blocking; all lenses, minor): the title height was measured by the table pane through a DOM query, only on scroll, so it went stale after a rewrap. The header now measures its own title block with a ResizeObserver and reports it through `onTitleHeight`; `TableScroll` is back to what the fold decision needs. Checked on the preview: after a width change without scrolling, `--title-h` matches the title block.
- Round 1 (architecture, minor): the fold offsets were copied numbers (18px, 22px). They are now built from named header spacing (`--header-pad-top`, `--header-pad-bottom`, `--header-row-gap`, `--header-pad-folded`).
- Round 1 (correctness, minor): the comment claimed only transforms move; it now says the page's foot margin grows with the slide. Measured on the preview with a layout-shift observer: fold and return score 0.000 on Pixel 7 and iPhone 13 emulation (production scores 0.274 and 0.343).

## Findings rejected, with reasons

- None rejected. Round 2 minors left as follow-ups (none blocking):
  - architecture: the fold's loop guard still reads the whole header height through a DOM query from the table pane; it errs safe (header height >= the slide).
  - architecture: the folded-state selector is repeated in several rules; `useTitleFold` could move to its own file; `useTitleHeight` has an unreachable `?? document.body` fallback.
  - accessibility-security: `overflow: clip` could be `overflow-y: clip` scoped to the fold's media query; in forced-colors mode the header rule (box-shadow) is dropped; the folded title stays in the accessibility tree at opacity 0 (it did before too, clipped to a 0fr row).
