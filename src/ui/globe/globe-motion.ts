import { geoCentroid, geoInterpolate, geoOrthographic } from "d3-geo";

import { mapColours } from "@/ui/map/map-colours.ts";
import { prefersReducedMotion } from "@/ui/reduced-motion.ts";

import { drawGlobe } from "./draw-globe.ts";
import type { GlobeMarks } from "./globe-marks-data.ts";
import type { GlobeView } from "./globe-view-data.ts";

/** The globe fills this share of the canvas's shorter side at zoom 1. */
const FIT = 0.44;
const MIN_ZOOM = 0.8;
const MAX_ZOOM = 6;
/** The globe's opening view: the Caribbean, tilted a little to show the north. */
const OPENING_LNG = 70;
const OPENING_LAT = -14;
/** Only the near half of the globe is drawn; the projection's detail, in pixels. */
const CLIP = 90;
const PRECISION = 0.5;
/** How far toward the ends the view leans from the origin, and how far it may tilt. */
const LEAN = 0.45;
const TILT = 16;
const MAX_TILT = 45;
const MAX_TURN_LAT = 75;
/** How long the globe takes to turn to a new choice, in ms. */
const TURN_MS = 520;
const CUBE = 3;
const HALF = 2;
const HALF_CIRCLE = 180;
const FULL_CIRCLE = 360;
/** Lines are shown complete, with no launch, after the person turns or zooms the globe. */
const LONG_AGO = Number.NEGATIVE_INFINITY;

/**
 * A new globe, facing the Caribbean, with nothing on it yet.
 * @returns The globe, as a getter.
 */
function createGlobeView(): () => GlobeView {
  const state: GlobeView = {
    colours: mapColours(() => document.documentElement),
    frame: 0,
    height: 1,
    marks: { arcs: [], ends: [], endsFirst: false },
    onLanded: (): void => {
      // Nobody is listening until the canvas says who is.
    },
    projection: geoOrthographic()
      .clipAngle(CLIP)
      .precision(PRECISION)
      .rotate([OPENING_LNG, OPENING_LAT, 0]),
    ratio: 1,
    started: LONG_AGO,
    turning: 0,
    width: 1,
    zoom: 1,
  };
  return (): GlobeView => state;
}

/**
 * Draws frames until the lines have all landed, then tells the globe's listener so (again on
 * every later redraw that shows them landed: drags, zooms, resizes; repeats change nothing).
 * While the globe turns to a new choice, the turn draws every frame, so this draws just the one.
 * @param view The globe.
 */
function redrawGlobe(view: () => GlobeView): void {
  const state = view();
  cancelAnimationFrame(state.frame);
  if (state.turning !== 0) {
    drawGlobe(view, performance.now());
    return;
  }
  function frame(now: number): void {
    const drawing = drawGlobe(view, now);
    state.frame = drawing ? requestAnimationFrame(frame) : 0;
    if (!drawing) {
      state.onLanded(state.marks);
    }
  }
  frame(performance.now());
}

/**
 * Reads the current theme's colours, once per theme change rather than every frame.
 * @param view The globe.
 */
function restyleGlobe(view: () => GlobeView): void {
  view().colours = mapColours(() => document.documentElement);
}

/**
 * Fits the canvas and the globe to the canvas's box, sharp on high-density screens.
 * @param view The globe.
 */
function resizeGlobe(view: () => GlobeView): void {
  const state = view();
  const box = state.canvas?.getBoundingClientRect();
  state.width = Math.max(1, box?.width ?? 1);
  state.height = Math.max(1, box?.height ?? 1);
  state.ratio = globalThis.devicePixelRatio || 1;
  if (state.canvas) {
    state.canvas.width = Math.round(state.width * state.ratio);
    state.canvas.height = Math.round(state.height * state.ratio);
  }
  state.projection
    .scale(Math.min(state.width, state.height) * FIT * state.zoom)
    .translate([state.width / HALF, state.height / HALF]);
}

/**
 * Ends a turn to a new choice, when the person takes over, and shows the lines complete.
 * @param view The globe.
 */
function takeOver(view: () => GlobeView): void {
  const state = view();
  cancelAnimationFrame(state.turning);
  state.turning = 0;
  state.started = LONG_AGO;
}

/**
 * Zooms by a factor, within limits, showing the lines complete.
 * @param view The globe.
 * @param factor Above 1 zooms in.
 */
function zoomGlobe(view: () => GlobeView, factor: number): void {
  const state = view();
  state.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, state.zoom * factor));
  takeOver(view);
  resizeGlobe(view);
  redrawGlobe(view);
}

/**
 * Turns the globe by some degrees, showing the lines complete. It never tips over a pole.
 * @param view The globe.
 * @param by Degrees east and north to turn the view.
 */
function turnGlobe(view: () => GlobeView, by: readonly [number, number]): void {
  const state = view();
  const [lambda, phi] = state.projection.rotate();
  state.projection.rotate([
    lambda + by[0],
    Math.max(-MAX_TURN_LAT, Math.min(MAX_TURN_LAT, phi - by[1])),
    0,
  ]);
  takeOver(view);
  redrawGlobe(view);
}

/**
 * Where to face for some marks: from the origin, leaning toward the middle of the ends, so the
 * launch and most landings are in view. With nothing to show, the globe stays where it is.
 * @param marks The marks.
 * @param current The globe's rotation now.
 * @returns The rotation.
 */
function facing(
  marks: GlobeMarks,
  current: readonly [number, number, number],
): readonly [number, number, number] {
  const points = [...marks.ends, ...(marks.origin ? [marks.origin] : [])].map(
    (point): [number, number] => [point[0], point[1]],
  );
  if (points.length === 0) {
    return current;
  }
  const middle = geoCentroid({ coordinates: points, type: "MultiPoint" });
  const [lng, lat] = marks.origin ? geoInterpolate([...marks.origin], middle)(LEAN) : middle;
  return [-lng, -Math.max(-MAX_TILT, Math.min(MAX_TILT, lat - TILT)), 0];
}

/**
 * Turns the globe to face new marks, then launches their lines. Without motion it faces them
 * at once and shows the lines complete.
 * @param view The globe.
 * @param marks The new marks.
 */
function showMarks(view: () => GlobeView, marks: GlobeMarks): void {
  const state = view();
  state.marks = marks;
  const from = state.projection.rotate();
  const to = facing(marks, [from[0], from[1], 0]);
  const [fromLng, fromLat] = from;
  const turn =
    ((((to[0] - fromLng) % FULL_CIRCLE) + FULL_CIRCLE + HALF_CIRCLE) % FULL_CIRCLE) - HALF_CIRCLE;
  const begin = performance.now();
  const still = prefersReducedMotion() || (marks.ends.length === 0 && !marks.origin);
  function spin(now: number): void {
    const share = still ? 1 : Math.min(1, (now - begin) / TURN_MS);
    const eased = 1 - (1 - share) ** CUBE;
    state.projection.rotate([fromLng + turn * eased, fromLat + (to[1] - fromLat) * eased, 0]);
    if (share < 1) {
      state.started = Number.POSITIVE_INFINITY;
      drawGlobe(view, now);
      state.turning = requestAnimationFrame(spin);
    } else {
      state.started = now;
      state.turning = 0;
      redrawGlobe(view);
    }
  }
  cancelAnimationFrame(state.frame);
  cancelAnimationFrame(state.turning);
  state.turning = 0;
  spin(begin);
}

export {
  createGlobeView,
  redrawGlobe,
  resizeGlobe,
  restyleGlobe,
  showMarks,
  TURN_MS,
  turnGlobe,
  zoomGlobe,
};
