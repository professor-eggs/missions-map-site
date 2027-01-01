Reviewed-Commit: 19989557d9c9b31244b1e27cb85cbbc4de8e49ff
Verdict: pass
Rounds: 2
Risk: medium (UI defaults inside src/ui and index.html; no data, config, Worker or deploy change)
Reviewers: correctness, data-integrity, architecture, accessibility-security (opus)

## Final verdicts (quoted verbatim from each reviewer)

- correctness: VERDICT: pass
- data-integrity: VERDICT: pass
- architecture: VERDICT: pass
- accessibility-security: VERDICT: pass

## Findings fixed (round 1)

- correctness (blocking): with the outlines arriving late, an open card vanished for about 1.5 s and
  lost focus, because the canvas's empty first draw counted as a landing. Only the current choice's
  landing counts now, with a regression test; also checked in Chromium with the outlines delayed.
- A saved light theme flashed dark before the app ran: index.html now applies it before first paint.
- The not-found link said "Go to the map" but leads to the globe: now "Go to the home page".
- The saved theme check only worked while the default was dark, and turnstile.ts repeated the default.
- The globe's failure message fix is now its own commit; comments that called the globe the exception
  were reworded.

## Findings rejected, with reasons

- None.

## Deferred minors (follow-up)

- The globe's 1:110m outlines leave out seven small CARICOM states (Antigua and Barbuda, Barbados,
  Dominica, Grenada, Saint Kitts and Nevis, Saint Lucia, Saint Vincent and the Grenadines). Not new,
  but the globe is now the first view. Raised with Xavier.
- The app still fetches the flat map's larger outlines at the start, before the globe's.
- The storage key "theme" is in both index.html and theme-choice.ts, with no test tying them.
