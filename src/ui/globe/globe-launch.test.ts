import { describe, expect, it } from "vitest";

import { DOTS_LEAD, drawnShares, endDots } from "./globe-launch.ts";
import type { GlobeMarks } from "./globe-marks-data.ts";

const KINGSTON_LNG = -76.79;
const KINGSTON_LAT = 17.97;
const LONDON_LNG = -0.13;
const LONDON_LAT = 51.51;
const LIFT = 0.1;
const KINGSTON = [KINGSTON_LNG, KINGSTON_LAT] as const;
const LONDON = [LONDON_LNG, LONDON_LAT] as const;

/**
 * One line between Kingston and London.
 * @param endsFirst Whether the line leaves Kingston, so its dot shows first.
 * @returns The marks.
 */
function marks(endsFirst: boolean): GlobeMarks {
  return {
    arcs: [{ end: KINGSTON, lift: LIFT, points: [KINGSTON, LONDON] }],
    ends: [KINGSTON],
    endsFirst,
    origin: LONDON,
  };
}

describe("globe launch", () => {
  it("shows the ends' dots before any line when the lines leave them", () => {
    expect.hasAssertions();
    const leaving = marks(true);
    expect(endDots(leaving, drawnShares(leaving, 0, false))).toStrictEqual([KINGSTON]);
    expect(drawnShares(leaving, DOTS_LEAD, false)).toStrictEqual([0]);
  });

  it("shows an end's dot only once its line lands otherwise", () => {
    expect.hasAssertions();
    const landing = marks(false);
    expect(endDots(landing, drawnShares(landing, DOTS_LEAD, false))).toStrictEqual([]);
    expect(endDots(landing, drawnShares(landing, 0, true))).toStrictEqual([KINGSTON]);
  });
});
