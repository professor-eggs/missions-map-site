import { select } from "d3-selection";
import { zoomIdentity } from "d3-zoom";

import { prefersReducedMotion } from "@/ui/reduced-motion.ts";

import type { ViewOf } from "./map-view.ts";
import type { ZoomTransform } from "./zoom-transform.ts";

const HALF = 0.5;
const CUBIC = 3;
const FOUR = 4;
const TWO = 2;

/**
 * Cubic ease-in-out, the camera's easing on the approved moodboard.
 * @param time Progress from 0 to 1.
 * @returns Eased progress.
 */
function easeInOut(time: number): number {
  return time < HALF ? FOUR * time ** CUBIC : 1 - (TWO - TWO * time) ** CUBIC * HALF;
}

/**
 * Sets the view's transform at once, through d3's zoom so dragging continues from it.
 * @param view The map.
 * @param transform The transform.
 */
function setTransform(view: ViewOf, transform: ZoomTransform): void {
  const { canvas, zoom } = view();
  if (canvas) {
    zoom.transform(select(canvas), transform);
  }
}

/**
 * The transform part-way between two, moving the map's centre in a straight line and the zoom
 * geometrically, so zooming and panning together never swing out to the side.
 * @param view The map.
 * @param ends Where the move starts and ends.
 * @param progress From 0 to 1.
 * @returns The transform.
 */
function between(
  view: ViewOf,
  ends: readonly [ZoomTransform, ZoomTransform],
  progress: number,
): ZoomTransform {
  const { size } = view();
  const [from, to] = ends;
  const middle: [number, number] = [size.width * HALF, size.height * HALF];
  const [startX, startY] = from.invert(middle);
  const [endX, endY] = to.invert(middle);
  const zoom = from.k * (to.k / from.k) ** progress;
  const centreX = startX + (endX - startX) * progress;
  const centreY = startY + (endY - startY) * progress;
  return zoomIdentity.translate(middle[0] - centreX * zoom, middle[1] - centreY * zoom).scale(zoom);
}

/**
 * Moves the camera to a transform over a duration. A new move cancels the one running and
 * starts from wherever the map is, so fast clicks retarget smoothly instead of jumping.
 * No motion under reduced motion.
 * @param view The map.
 * @param target The transform to reach.
 * @param duration How long, in milliseconds.
 */
function animateTo(view: ViewOf, target: ZoomTransform, duration: number): void {
  const state = view();
  globalThis.cancelAnimationFrame(state.frame);
  if (prefersReducedMotion() || duration <= 0) {
    setTransform(view, target);
    return;
  }
  const ends = [state.transform, target] as const;
  const started = performance.now();
  function step(now: number): void {
    const progress = Math.min(1, (now - started) / duration);
    setTransform(view, between(view, ends, easeInOut(progress)));
    if (progress < 1) {
      state.frame = globalThis.requestAnimationFrame(step);
    }
  }
  state.frame = globalThis.requestAnimationFrame(step);
}

/**
 * Stops a running camera move where it is (a drag or wheel takes over).
 * @param view The map.
 */
function stopMoving(view: ViewOf): void {
  globalThis.cancelAnimationFrame(view().frame);
}

export { animateTo, stopMoving };
