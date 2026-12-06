/** The canvas's 2D context, read through a getter (it is a large mutable object). */
type Pen = () => CanvasRenderingContext2D;

/** How a line or area is painted. */
interface Ink {
  readonly colour: string;
  /** Opacity, 1 when absent. */
  readonly alpha?: number;
  /** Line width in CSS pixels; areas ignore it. */
  readonly width?: number;
}

export type { Ink, Pen };
