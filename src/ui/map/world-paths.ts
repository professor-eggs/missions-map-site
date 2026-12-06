import { geoGraticule, geoPath } from "d3-geo";

import { mercator } from "./projection.ts";
import { worldLayers } from "./world-layers.ts";
import type { WorldPaths } from "./world-paths-data.ts";
import type { WorldTopology } from "./world-topology.ts";

/** Graticule lines every 10°, kept off the poles that Mercator cannot show. */
const GRATICULE_STEP = 10;
const EAST = 180;
const SOUTH = -80;
const NORTH = 84;
const GRATICULE_EXTENT: [[number, number], [number, number]] = [
  [-EAST, SOUTH],
  [EAST, NORTH],
];
/** Two decimals of map units is far finer than a screen pixel at any zoom the map allows. */
const DIGITS = 2;

/**
 * Builds the flat map's layers once, projected to Mercator: land, the borders between
 * countries, coastlines and the graticule.
 * @param world The topology, as a getter (it is a large mutable object).
 * @returns The layers.
 */
function worldPaths(world: () => WorldTopology): WorldPaths {
  const layers = worldLayers(world);
  const toPath = geoPath(mercator).digits(DIGITS);
  return {
    borders: toPath(layers.borders) ?? "",
    coast: toPath(layers.coast) ?? "",
    graticule:
      toPath(
        geoGraticule().step([GRATICULE_STEP, GRATICULE_STEP]).extentMajor(GRATICULE_EXTENT)(),
      ) ?? "",
    land: toPath(layers.land) ?? "",
  };
}

export { worldPaths };
