import { select } from "d3-selection";
import { zoom as d3Zoom, zoomIdentity } from "d3-zoom";

import { stopMoving } from "./animate-view.ts";
import { startTransform } from "./camera.ts";
import { mapColours } from "./map-colours.ts";
import { placeOpenCard, redraw } from "./map-controller.ts";
import { letGo, present, reaim, resize } from "./map-moves.ts";
import type { MapContent, MapView } from "./map-view.ts";

/**
 * Sizes the map, opens it on the Caribbean and marks it attached. A card opened from the
 * table before the world's outlines arrived is presented now, when the map has a size and
 * extents to move within.
 * @param view The map.
 * @param canvas The map's canvas, as a getter.
 * @param pane The map's pane, as a getter.
 */
function start(
  view: () => MapView,
  canvas: () => HTMLCanvasElement,
  pane: () => HTMLElement,
): void {
  const state = view();
  select(canvas()).call(state.zoom);
  resize(view, pane().getBoundingClientRect());
  state.zoom.transform(select(canvas()), startTransform(state.size));
  state.attached = true;
  if (state.content()?.target) {
    present(view);
  }
}

/**
 * A new map state, with d3's zoom wired to redraw the map and move the open card. A drag or
 * wheel the person starts stops any camera move in progress.
 * @param content What the map shows, as a getter.
 * @returns The map, as a getter.
 */
function createMapView(content: () => MapContent | undefined): () => MapView {
  const state: MapView = {
    colours: () => mapColours(() => document.documentElement),
    content,
    frame: 0,
    ratio: 1,
    size: { height: 1, width: 1 },
    transform: zoomIdentity,
    /* D3's default filter (no right or middle button; ctrl only for trackpad pinch), minus
       double-click zoom: that is d3's own animated move, which would ignore reduced motion. */
    zoom: d3Zoom<HTMLCanvasElement, unknown>().filter(
      (event: Readonly<{ type: string; button?: number; ctrlKey?: boolean }>) =>
        event.type !== "dblclick" &&
        (event.ctrlKey !== true || event.type === "wheel") &&
        (event.button ?? 0) === 0,
    ),
  };
  function view(): MapView {
    return state;
  }
  state.zoom.on("zoom", (event: Readonly<{ transform: MapView["transform"] }>) => {
    state.transform = event.transform;
    redraw(view);
    placeOpenCard(view);
  });
  state.zoom.on("start", (event: Readonly<{ sourceEvent: unknown }>) => {
    if (typeof event.sourceEvent === "object" && event.sourceEvent !== null) {
      letGo(view);
      stopMoving(view);
    }
  });
  return view;
}

/**
 * Wires the canvas to d3's zoom, sizes it to its pane, draws the opening view, and keeps it
 * sized and themed.
 * @param view The map.
 * @param pane The pane, as a getter.
 * @returns What undoes it.
 */
function attachMap(view: () => MapView, pane: () => HTMLElement): () => void {
  const state = view();
  const { canvas } = state;
  function recolour(): void {
    redraw(view);
  }
  if (!canvas) {
    return (): void => {
      stopMoving(view);
    };
  }
  start(view, () => canvas, pane);
  const resized = new ResizeObserver(() => {
    resize(view, pane().getBoundingClientRect());
    redraw(view);
    placeOpenCard(view);
    reaim(view);
  });
  resized.observe(pane());
  const scheme = globalThis.matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", recolour);
  // The theme button sets data-theme on the root; the canvas reads its colours from there.
  const themed = new MutationObserver(recolour);
  themed.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return (): void => {
    state.attached = false;
    stopMoving(view);
    themed.disconnect();
    resized.disconnect();
    scheme.removeEventListener("change", recolour);
  };
}

export { attachMap, createMapView };
