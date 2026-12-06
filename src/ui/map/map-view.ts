import type { ZoomBehavior } from "d3-zoom";

import type { MapColours, MapShapes } from "./draw-map.ts";
import type { DotCity } from "./map-dots.ts";
import type { Size } from "./size.ts";
import type { ZoomTransform } from "./zoom-transform.ts";

/** Where the camera goes and what the card hangs from when something opens. */
interface MapTarget {
  /** Changes whenever a different city or country opens, which moves the camera. */
  readonly key: string;
  /** The point the card hangs from, [longitude, latitude]; none docks the card. */
  readonly anchor?: readonly [number, number];
  readonly zoom: "city" | "country";
}

/**
 * Where the camera holds the city or country that opened, so a change of the map's size (on
 * phones the map grows as a card opens) aims it again. The visitor moving the map ends it.
 */
interface MapAim {
  /** The point the card hangs from, [longitude, latitude]. */
  readonly anchor: readonly [number, number];
  /** The zoom the move chose. */
  readonly scale: number;
  /** When the move lands, on the performance clock. */
  readonly until: number;
}

/** What the map shows, from the page's state. */
interface MapContent {
  readonly shapes: MapShapes;
  readonly cities: readonly DotCity[];
  readonly activeId?: string;
  /** In a country view, the country: cities without its diplomatic mission are dimmed. */
  readonly sourceId?: string;
  /** In a country view, its capital, [longitude, latitude]. */
  readonly home?: readonly [number, number];
  readonly target?: MapTarget;
  /** The card opens without taking focus: the view was just switched with it open. */
  readonly quiet?: true;
}

/**
 * The map's working state. The canvas is drawn imperatively, so this lives outside Solid's
 * reactivity: d3's zoom updates the transform, and every change redraws.
 */
interface MapView {
  transform: ZoomTransform;
  size: Size;
  /** Device pixels per CSS pixel. */
  ratio: number;
  canvas?: HTMLCanvasElement;
  card?: HTMLElement;
  /** What had focus when a card opened, so closing the card can hand focus back. */
  returnFocus?: HTMLElement;
  /** True once the canvas is sized and has its zoom extents; camera moves wait for it. */
  attached?: boolean;
  /** The pending "open the card" step of a camera move. */
  timer?: ReturnType<typeof setTimeout>;
  /** What the camera holds in view, from a move to a city or country until the map is moved. */
  aim?: MapAim;
  /** The running camera move's next animation frame. */
  frame: number;
  readonly zoom: ZoomBehavior<HTMLCanvasElement, unknown>;
  /** What the map shows: the latest content the page handed over, once there is one. */
  readonly content: () => MapContent | undefined;
  readonly colours: () => MapColours;
}

/** Helpers take the view through a getter: it holds DOM elements, which are mutable. */
type ViewOf = () => MapView;

export type { MapAim, MapContent, MapTarget, MapView, ViewOf };
