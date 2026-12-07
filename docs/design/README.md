# Notes for the production build (from Xavier, 2026-12-01)

The round 3 moodboard is the approved design. It is kept privately; ask Xavier for access.

The production build must also do these things, which the moodboard does not do yet:

1. **Order.** (Xavier, 2026-12-02, replacing the spreadsheet-order rule.) Cities sort by region, then A to Z within each region, as the moodboard does. Countries (columns) keep the source order: the 14 states, then the OECS.
2. **Column header.** Use "City", not "Host city", everywhere the moodboard says "Host city".

These items are approved as shown:

- The phone city list.
- A one-column city card at 75% background opacity, with no mission-type or confidence tags.
- Smooth switching between cities.
- Zoom and pan controls.
- The country view: clicking a flag centres the map on that country, dims the other cities and lists its cities. There are no lines on the flat map, and no back link or switch in the card.
- The comet-trail globe in coral.

These were dropped:

- The back link and switch in the country card.
- Route lines on the flat map.
- The line-colour switch.

Added 2026-12-03 (Xavier chose option C for both):

- **About page as a despatch.** The About text sits on one sheet with a coral-ruled margin carrying two vertical file tabs, a letterhead with a small seal, and the last-updated date as a tilted stamp (ink text in a coral border, so no new colour). The seal is drawn for this site: a dotted ring, its lettering, and a globe grid. It must never copy or suggest the CARICOM emblem or any state seal. On phones the margin narrows and the tabs are hidden.
- **Iris between map and globe.** Pressing the globe switch on the home page opens the new view as a circle from the pane's top right, near the switch (about half a second). Only the pane takes part; the rest of the page changes at once. Under reduced motion, without view-transition support, from another page, or with Back and Forward, the views swap at once.
