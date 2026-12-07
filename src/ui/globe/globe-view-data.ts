import type { GeoProjection } from "d3-geo";

import type { MapColours } from "@/ui/map/draw-map.ts";
import type { WorldLayers } from "@/ui/map/world-layers-data.ts";

import type { GlobeMarks } from "./globe-marks-data.ts";

/**
 * The globe's drawing state. It changes on every frame and pointer move, outside Solid's
 * tracking, so it is one plain object that the globe's functions read through a getter.
 */
interface GlobeView {
  canvas?: HTMLCanvasElement;
  /** Orthographic; its rotation is the globe's turn and its scale the zoom. */
  readonly projection: GeoProjection;
  /** The canvas's size in CSS pixels, and device pixels per CSS pixel. */
  width: number;
  height: number;
  ratio: number;
  /** Zoom on top of the scale that fits the globe in the canvas. */
  zoom: number;
  layers?: WorldLayers;
  colours: MapColours;
  marks: GlobeMarks;
  /** When the lines started to draw, in animation-frame time. */
  started: number;
  /** The pending animation frame, 0 for none. */
  frame: number;
  /** Told each time a frame shows every line landed, with the marks it shows: once a launch
      ends, and again on every later redraw, so it must not count calls. */
  onLanded: (marks: GlobeMarks) => void;
  /** The pending frame of a turn to a new choice, 0 for none; it draws every frame itself. */
  turning: number;
}

export type { GlobeView };
