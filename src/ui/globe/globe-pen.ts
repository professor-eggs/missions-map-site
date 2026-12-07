import type { Ink, Pen } from "./globe-pen-data.ts";

const FULL_TURN = Math.PI + Math.PI;

/**
 * Traces a shape and strokes it.
 * @param pen The canvas.
 * @param ink The colour, opacity and width.
 * @param shape Traces the shape on the canvas.
 */
function strokeWith(pen: Pen, ink: Ink, shape: () => void): void {
  const context = pen();
  context.beginPath();
  shape();
  context.strokeStyle = ink.colour;
  context.globalAlpha = ink.alpha ?? 1;
  context.lineWidth = ink.width ?? 1;
  context.stroke();
  context.globalAlpha = 1;
}

/**
 * Traces a shape and fills it.
 * @param pen The canvas.
 * @param ink The colour and opacity.
 * @param shape Traces the shape on the canvas.
 */
function fillWith(pen: Pen, ink: Ink, shape: () => void): void {
  const context = pen();
  context.beginPath();
  shape();
  context.fillStyle = ink.colour;
  context.globalAlpha = ink.alpha ?? 1;
  context.fill();
  context.globalAlpha = 1;
}

/**
 * Traces a circle.
 * @param pen The canvas.
 * @param centre Its centre on screen.
 * @param radius Its radius.
 */
function circle(pen: Pen, centre: Readonly<{ left: number; top: number }>, radius: number): void {
  pen().arc(centre.left, centre.top, radius, 0, FULL_TURN);
}

export { circle, fillWith, strokeWith };
