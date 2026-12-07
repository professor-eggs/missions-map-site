import type { Dot } from "./map-dots.ts";
import type { Size } from "./size.ts";
import type { ZoomTransform } from "./zoom-transform.ts";

/** Graticule strength, and line widths in screen pixels. */
const GRATICULE_ALPHA = 0.18;
const GRATICULE_WIDTH = 0.6;
const BORDER_WIDTH = 0.5;
const COAST_WIDTH = 0.8;
const DOT_OUTLINE = 1.5;
const RING_GAP = 6;
const RING_WIDTH = 2;
/** How much wider the paper halo under the ring is, in CSS pixels. */
const RING_HALO = 2;
const DIM_ALPHA = 0.22;
/** The capital marker in a country view: an outer ring and a filled centre. */
const HOME_RING = 12;
const HOME_DOT = 5.5;
const FULL_TURN = Math.PI + Math.PI;

/** The map's layers, ready to draw. */
interface MapShapes {
  readonly land: Path2D;
  readonly borders: Path2D;
  readonly coast: Path2D;
  readonly graticule: Path2D;
}

/** The theme's colours, read from the page's CSS custom properties. */
interface MapColours {
  readonly sea: string;
  readonly land: string;
  readonly coast: string;
  readonly line: string;
  readonly mark: string;
  readonly paper: string;
}

/** Everything one frame shows. */
interface MapScene {
  readonly size: Size;
  /** Device pixels per CSS pixel. */
  readonly ratio: number;
  readonly transform: ZoomTransform;
  readonly shapes: MapShapes;
  readonly colours: MapColours;
  readonly dots: readonly Dot[];
  /** In a country view, the country's capital on screen. */
  readonly home?: readonly [number, number];
}

/**
 * Draws the layers in map units; the transform is already set.
 * @param context The canvas context, as a getter.
 * @param scene The frame.
 */
function drawLayers(context: () => CanvasRenderingContext2D, scene: MapScene): void {
  const draw = context();
  const { colours, shapes, transform } = scene;
  draw.strokeStyle = colours.line;
  draw.globalAlpha = GRATICULE_ALPHA;
  draw.lineWidth = GRATICULE_WIDTH / transform.k;
  draw.stroke(shapes.graticule);
  draw.globalAlpha = 1;
  draw.fillStyle = colours.land;
  draw.fill(shapes.land);
  draw.strokeStyle = colours.coast;
  draw.lineWidth = BORDER_WIDTH / transform.k;
  draw.stroke(shapes.borders);
  draw.lineWidth = COAST_WIDTH / transform.k;
  draw.stroke(shapes.coast);
}

/**
 * Draws the sea, graticule, land, borders and coasts.
 * @param context The canvas context, as a getter.
 * @param scene The frame.
 */
function drawBase(context: () => CanvasRenderingContext2D, scene: MapScene): void {
  const draw = context();
  const { colours, ratio, size, transform } = scene;
  draw.setTransform(ratio, 0, 0, ratio, 0, 0);
  draw.fillStyle = colours.sea;
  draw.fillRect(0, 0, size.width, size.height);
  const scale = ratio * transform.k;
  draw.setTransform(scale, 0, 0, scale, ratio * transform.x, ratio * transform.y);
  drawLayers(context, scene);
}

/**
 * Draws one circle.
 * @param context The canvas context, as a getter.
 * @param centre The centre, in screen pixels.
 * @param radius The radius.
 */
function circle(
  context: () => CanvasRenderingContext2D,
  centre: readonly [number, number],
  radius: number,
): void {
  const draw = context();
  draw.beginPath();
  draw.arc(centre[0], centre[1], radius, 0, FULL_TURN);
}

/**
 * Fills the current path and outlines it, as every dot is drawn.
 * @param context The canvas context, as a getter.
 * @param fill The fill colour.
 * @param outline The outline colour.
 */
function fillAndOutline(
  context: () => CanvasRenderingContext2D,
  fill: string,
  outline: string,
): void {
  const draw = context();
  draw.fillStyle = fill;
  draw.fill();
  draw.strokeStyle = outline;
  draw.lineWidth = DOT_OUTLINE;
  draw.stroke();
}

/**
 * Rings the open city in coral over a paper halo, which keeps the ring visible on the sea
 * (WCAG 1.4.11).
 * @param context The canvas context, as a getter.
 * @param scene The frame.
 * @param dot The open city's dot.
 */
function drawRing(
  context: () => CanvasRenderingContext2D,
  scene: MapScene,
  dot: MapScene["dots"][number],
): void {
  const draw = context();
  circle(context, [dot.left, dot.top], dot.radius + RING_GAP);
  draw.strokeStyle = scene.colours.paper;
  draw.lineWidth = RING_WIDTH + RING_HALO;
  draw.stroke();
  draw.strokeStyle = scene.colours.mark;
  draw.lineWidth = RING_WIDTH;
  draw.stroke();
}

/**
 * Draws the city dots, the open city's ring, and dims the cities a country view leaves out.
 * @param context The canvas context, as a getter.
 * @param scene The frame.
 */
function drawDots(context: () => CanvasRenderingContext2D, scene: MapScene): void {
  const draw = context();
  const { colours, dots, ratio } = scene;
  draw.setTransform(ratio, 0, 0, ratio, 0, 0);
  for (const dot of dots) {
    draw.globalAlpha = dot.dim ? DIM_ALPHA : 1;
    if (dot.active) {
      drawRing(context, scene, dot);
    }
    circle(context, [dot.left, dot.top], dot.radius);
    fillAndOutline(context, colours.mark, colours.paper);
  }
  draw.globalAlpha = 1;
}

/**
 * Marks the country's capital in a country view, in the line colour (approved moodboard).
 * @param context The canvas context, as a getter.
 * @param scene The frame.
 */
function drawHome(context: () => CanvasRenderingContext2D, scene: MapScene): void {
  const { colours, home } = scene;
  if (!home) {
    return;
  }
  const draw = context();
  circle(context, home, HOME_RING);
  draw.strokeStyle = colours.line;
  draw.lineWidth = RING_WIDTH;
  draw.stroke();
  circle(context, home, HOME_DOT);
  fillAndOutline(context, colours.line, colours.paper);
}

/**
 * Draws one frame of the flat map.
 * @param context The canvas context, as a getter (it is a mutable object).
 * @param scene The frame.
 */
function drawMap(context: () => CanvasRenderingContext2D, scene: MapScene): void {
  drawBase(context, scene);
  drawDots(context, scene);
  drawHome(context, scene);
}

export type { MapColours, MapShapes };
export { drawMap };
