import { geoDistance } from "d3-geo";

import { prefersReducedMotion } from "@/ui/reduced-motion.ts";

import { drawArc } from "./draw-arc.ts";
import { drawSurface } from "./draw-surface.ts";
import { drawnShares, endDots } from "./globe-launch.ts";
import type { LngLat } from "./globe-marks-data.ts";
import type { Pen } from "./globe-pen-data.ts";
import { circle, fillWith, strokeWith } from "./globe-pen.ts";
import type { GlobeView } from "./globe-view-data.ts";

const END_DOT = 3.2;
const ORIGIN_DOT = 5.5;
const DOT_OUTLINE = 1.2;
const HALF = 2;
const HALF_TURN = Math.PI / HALF;

/**
 * A dot on the globe's surface, when it faces the viewer.
 * @param view The globe.
 * @param pen The canvas.
 * @param mark Where, how big and what colour.
 */
function dot(
  view: () => GlobeView,
  pen: Pen,
  mark: Readonly<{ at: LngLat; radius: number; colour: string }>,
): void {
  const { colours, height, projection, width } = view();
  const centre = projection.invert?.([width / HALF, height / HALF]) ?? [0, 0];
  const [left = 0, top = 0] = projection([...mark.at]) ?? [];
  function trace(): void {
    circle(pen, { left, top }, mark.radius);
  }
  if (geoDistance([...mark.at], centre) < HALF_TURN) {
    fillWith(pen, { colour: mark.colour }, trace);
    strokeWith(pen, { colour: colours.paper, width: DOT_OUTLINE }, trace);
  }
}

/**
 * Draws the lines as far as they have drawn, a dot where each finished line lands (every end
 * at once when there are no lines, or when the lines leave the ends), and the origin.
 * @param view The globe.
 * @param pen The canvas.
 * @param now The frame's time.
 * @returns True while lines are still drawing.
 */
function drawMarks(view: () => GlobeView, pen: Pen, now: number): boolean {
  const state = view();
  const { arcs, origin } = state.marks;
  const shares = drawnShares(state.marks, now - state.started, prefersReducedMotion());
  for (const pass of ["edge", "line"] as const) {
    for (const [index, arc] of arcs.entries()) {
      const share = shares[index] ?? 1;
      if (share > 0) {
        drawArc(view, pen, { arc, pass, share });
      }
    }
  }
  for (const end of endDots(state.marks, shares)) {
    dot(view, pen, { at: end, colour: state.colours.mark, radius: END_DOT });
  }
  if (origin) {
    dot(view, pen, { at: origin, colour: state.colours.line, radius: ORIGIN_DOT });
  }
  return shares.some((share) => share < 1);
}

/**
 * Draws a frame: the globe, each line as far as it has drawn, a dot where each finished line
 * lands (every end at once when there are no lines, or when the lines leave the ends), and the
 * origin.
 * @param view The globe.
 * @param now The frame's time.
 * @returns True while lines are still drawing, so another frame is needed.
 */
function drawGlobe(view: () => GlobeView, now: number): boolean {
  const state = view();
  const { canvas } = state;
  const context = canvas?.getContext("2d");
  if (!context) {
    return false;
  }
  const ready: CanvasRenderingContext2D = context;
  function pen(): CanvasRenderingContext2D {
    return ready;
  }
  context.setTransform(state.ratio, 0, 0, state.ratio, 0, 0);
  context.clearRect(0, 0, state.width, state.height);
  context.lineCap = "round";
  drawSurface(view, pen);
  return drawMarks(view, pen, now);
}

export { drawGlobe };
