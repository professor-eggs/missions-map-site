import type { GlobeMarks, LngLat } from "./globe-marks-data.ts";

/**
 * Each line starts this long after the one before, and takes this long to draw, in ms. With
 * many lines the stagger shrinks, so every launch is over within the budget (under 5 s).
 */
const STAGGER = 34;
const GROW = 560;
const STAGGER_BUDGET = 2400;
/** With the ends' dots shown first, the lines wait this long after the turn so the dots read
    before the lines leave them, in ms. */
const DOTS_LEAD = 320;
/** The slowest launch, from the end of the globe's turn until the last line lands, in ms. */
const LAUNCH_MS = DOTS_LEAD + STAGGER_BUDGET + GROW;
const CUBE = 3;

/**
 * How far one line has drawn: 0 before it starts, 1 when done.
 * @param index The line's place in the launch order.
 * @param elapsed Time since the lines started, in ms.
 * @param count How many lines launch.
 * @returns The share drawn, eased so each line slows as it lands.
 */
function drawnShare(index: number, elapsed: number, count: number): number {
  const stagger = Math.min(STAGGER, STAGGER_BUDGET / count);
  const share = Math.max(0, Math.min(1, (elapsed - index * stagger) / GROW));
  return 1 - (1 - share) ** CUBE;
}

/**
 * How far each line has drawn. Lines that leave the ends wait for the ends' dots to show.
 * @param marks The marks.
 * @param elapsed Time since the lines could start (after the globe's turn), in ms.
 * @param still Reduced motion: every line shows complete.
 * @returns One share per line, 0 to 1.
 */
function drawnShares(marks: GlobeMarks, elapsed: number, still: boolean): number[] {
  const after = elapsed - (marks.endsFirst ? DOTS_LEAD : 0);
  return marks.arcs.map((_, index) => (still ? 1 : drawnShare(index, after, marks.arcs.length)));
}

/**
 * Where the ends' dots show: every end when there are no lines or the lines leave the ends,
 * otherwise only where a line has landed.
 * @param marks The marks.
 * @param shares How far each line has drawn.
 * @returns The dots' places.
 */
function endDots(marks: GlobeMarks, shares: readonly number[]): readonly LngLat[] {
  if (marks.arcs.length === 0 || marks.endsFirst) {
    return marks.ends;
  }
  return marks.arcs.filter((_, index) => shares[index] === 1).map((arc) => arc.end);
}

export { DOTS_LEAD, drawnShares, endDots, LAUNCH_MS };
