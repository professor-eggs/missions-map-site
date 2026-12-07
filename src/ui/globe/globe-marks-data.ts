/** A point as d3 reads it: longitude, then latitude. */
type LngLat = readonly [number, number];

/** One line on the globe: points along the great circle, and how high its middle rises. */
interface GlobeArc {
  readonly points: readonly LngLat[];
  /** The lift at the middle, as a share of the globe's radius. */
  readonly lift: number;
  /** The end the line lands at or leaves from, where its dot goes once it has drawn. */
  readonly end: LngLat;
}

/** What the globe draws for a scene. */
interface GlobeMarks {
  /** Lines, nearest first, so the launch reads outward. */
  readonly arcs: readonly GlobeArc[];
  readonly ends: readonly LngLat[];
  readonly origin?: LngLat;
  /** The lines leave the ends (an open city's arriving lines), so the ends' dots show first and
      the lines shoot out from them (Xavier, 2026-12-04). Otherwise each dot shows as its line lands. */
  readonly endsFirst: boolean;
}

/** A point on screen, and whether the globe hides it. */
interface ScreenPoint {
  /** Pixels from the canvas's left and top edges. */
  readonly left: number;
  readonly top: number;
  readonly visible: boolean;
}

export type { GlobeArc, GlobeMarks, LngLat, ScreenPoint };
