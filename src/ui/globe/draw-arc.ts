import type { GlobeArc, ScreenPoint } from "./globe-marks-data.ts";
import type { Ink, Pen } from "./globe-pen-data.ts";
import { circle, fillWith, strokeWith } from "./globe-pen.ts";
import type { GlobeView } from "./globe-view-data.ts";
import { liftArc } from "./lift-arc.ts";

/**
 * The finished line: solid coral with a thin edge in the page colour, so it keeps 3:1 against
 * whatever it crosses in both themes (Xavier chose option C, 2026-12-03).
 */
const LINE_WIDTH = 1.5;
const EDGE = 2;
/** The comet: its tail's share of the line, how faint the tail starts, the ball and halo. */
const TAIL_SHARE = 0.35;
const TAIL_MIN = 2;
const TAIL_FAINT = 0.2;
const TAIL_WIDTH = 1.8;
const BALL = 3;
const HALO = 2.2;
const HALO_ALPHA = 0.25;

/**
 * Traces the visible runs of a line.
 * @param pen The canvas.
 * @param points The line's points.
 */
function trace(pen: Pen, points: readonly ScreenPoint[]): void {
  let down = false;
  for (const point of points) {
    if (point.visible && down) {
      pen().lineTo(point.left, point.top);
    } else if (point.visible) {
      pen().moveTo(point.left, point.top);
    }
    down = point.visible;
  }
}

/**
 * The comet's tail: segments that brighten and widen toward the head.
 * @param pen The canvas.
 * @param points The drawn points; the last is the head.
 * @param colour The line colour.
 */
function tail(pen: Pen, points: readonly ScreenPoint[], colour: string): void {
  const length = Math.max(TAIL_MIN, Math.round(points.length * TAIL_SHARE));
  const run = points.slice(Math.max(0, points.length - 1 - length));
  for (const [step, point] of run.entries()) {
    const next = run[step + 1];
    if (next) {
      const ink: Ink = {
        alpha: TAIL_FAINT + ((1 - TAIL_FAINT) * step) / length,
        colour,
        width: 1 + (TAIL_WIDTH * step) / length,
      };
      strokeWith(pen, ink, () => {
        trace(pen, [point, next]);
      });
    }
  }
}

/**
 * The comet's head: a ball with a soft halo.
 * @param pen The canvas.
 * @param head Where the line has reached.
 * @param colour The line colour.
 */
function ball(pen: Pen, head: ScreenPoint, colour: string): void {
  if (head.visible) {
    fillWith(pen, { alpha: HALO_ALPHA, colour }, () => {
      circle(pen, head, BALL * HALO);
    });
    fillWith(pen, { colour }, () => {
      circle(pen, head, BALL);
    });
  }
}

/**
 * Draws one pass of a line as far as it has drawn: its page-coloured edge, or the coral line
 * with a comet at its head until it lands. Every edge is drawn before any line, so one line's
 * edge never cuts through another where they run close.
 * @param view The globe.
 * @param pen The canvas.
 * @param drawing The line, the share of it drawn, and the pass.
 */
function drawArc(
  view: () => GlobeView,
  pen: Pen,
  drawing: Readonly<{ arc: GlobeArc; share: number; pass: "edge" | "line" }>,
): void {
  const { arc, share } = drawing;
  const colour = view().colours.mark;
  const points = liftArc(view, arc, Math.max(1, Math.round(share * (arc.points.length - 1))));
  if (drawing.pass === "edge") {
    strokeWith(pen, { colour: view().colours.paper, width: LINE_WIDTH + EDGE }, () => {
      trace(pen, points);
    });
    return;
  }
  strokeWith(pen, { colour, width: LINE_WIDTH }, () => {
    trace(pen, points);
  });
  const head = points.at(-1);
  if (share < 1 && head) {
    tail(pen, points, colour);
    ball(pen, head, colour);
  }
}

export { drawArc };
