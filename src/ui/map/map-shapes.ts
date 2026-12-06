import type { MapShapes } from "./draw-map.ts";
import type { WorldPaths } from "./world-paths-data.ts";

/**
 * The world's layers as canvas paths, built once and redrawn at every frame.
 * @param paths The layers as SVG path data.
 * @returns The canvas paths.
 */
function mapShapes(paths: WorldPaths): MapShapes {
  return {
    borders: new Path2D(paths.borders),
    coast: new Path2D(paths.coast),
    graticule: new Path2D(paths.graticule),
    land: new Path2D(paths.land),
  };
}

export { mapShapes };
