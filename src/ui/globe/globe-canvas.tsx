import type { JSX } from "@solidjs/web";
import { createEffect, onSettled } from "solid-js";

import type { WorldLayers } from "@/ui/map/world-layers-data.ts";

import { GlobeControls } from "./globe-controls.tsx";
import type { GlobeMarks } from "./globe-marks-data.ts";
import {
  createGlobeView,
  redrawGlobe,
  resizeGlobe,
  restyleGlobe,
  showMarks,
} from "./globe-motion.ts";
import { GlobeSurface } from "./globe-surface.tsx";
import type { GlobeView } from "./globe-view-data.ts";

/**
 * Keeps the globe sized to its box and in the current theme.
 * @param view The globe.
 * @returns What undoes it.
 */
function watchGlobe(view: () => GlobeView): () => void {
  const { canvas } = view();
  function redraw(): void {
    restyleGlobe(view);
    resizeGlobe(view);
    redrawGlobe(view);
  }
  const resized = new ResizeObserver(redraw);
  if (canvas) {
    resized.observe(canvas);
  }
  const scheme = globalThis.matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", redraw);
  // The theme button sets data-theme on the root; the canvas reads its colours from there.
  const themed = new MutationObserver(redraw);
  themed.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  redraw();
  return (): void => {
    cancelAnimationFrame(view().frame);
    cancelAnimationFrame(view().turning);
    resized.disconnect();
    themed.disconnect();
    scheme.removeEventListener("change", redraw);
  };
}

/**
 * The globe: Natural Earth 1:110m on an orthographic projection, with a graticule and the
 * chosen diplomatic missions as coral comet trails. Drag to turn it, pinch (or wheel once it
 * has focus) to zoom, or use the arrow keys and + and − on the focused globe. The table beside it is its
 * accessible alternative.
 * @param props The world's outlines (as a getter: they load, and are large) and what to draw.
 * @returns The canvas and its controls, for the globe pane.
 */
function GlobeCanvas(
  props: Readonly<{
    layers: () => WorldLayers;
    marks: GlobeMarks;
    /** Told when every line of the marks has landed. */
    onLanded: (marks: GlobeMarks) => void;
  }>,
): JSX.Element {
  const view = createGlobeView();
  createEffect(
    () => props.onLanded,
    (onLanded) => {
      view().onLanded = onLanded;
    },
  );
  onSettled(() => watchGlobe(view));
  createEffect(
    () => props.layers(),
    (layers) => {
      view().layers = layers;
      redrawGlobe(view);
    },
  );
  createEffect(
    () => props.marks,
    (marks) => {
      showMarks(view, marks);
    },
  );
  return (
    <>
      <GlobeSurface view={view} />
      <GlobeControls view={view} />
    </>
  );
}

export { GlobeCanvas };
