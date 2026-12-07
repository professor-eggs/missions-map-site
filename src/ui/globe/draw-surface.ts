import { geoGraticule10, geoPath } from "d3-geo";

import type { Pen } from "./globe-pen-data.ts";
import { fillWith, strokeWith } from "./globe-pen.ts";
import type { GlobeView } from "./globe-view-data.ts";

const GRATICULE_ALPHA = 0.28;
const GRATICULE_WIDTH = 0.6;
const BORDER_WIDTH = 0.4;
const COAST_WIDTH = 0.7;
const EDGE_ALPHA = 0.5;
const SPHERE = { type: "Sphere" } as const;
const GRATICULE = geoGraticule10();

/**
 * The globe itself: sea, graticule, land, borders, coast and its edge, in the theme's map
 * colours.
 * @param view The globe.
 * @param pen The canvas.
 */
function drawSurface(view: () => GlobeView, pen: Pen): void {
  const { colours, layers, projection } = view();
  const path = geoPath(projection, pen());
  fillWith(pen, { colour: colours.sea }, () => {
    path(SPHERE);
  });
  strokeWith(pen, { alpha: GRATICULE_ALPHA, colour: colours.line, width: GRATICULE_WIDTH }, () => {
    path(GRATICULE);
  });
  if (layers) {
    fillWith(pen, { colour: colours.land }, () => {
      path(layers.land);
    });
    strokeWith(pen, { colour: colours.coast, width: BORDER_WIDTH }, () => {
      path(layers.borders);
    });
    strokeWith(pen, { colour: colours.coast, width: COAST_WIDTH }, () => {
      path(layers.coast);
    });
  }
  strokeWith(pen, { alpha: EDGE_ALPHA, colour: colours.coast }, () => {
    path(SPHERE);
  });
}

export { drawSurface };
