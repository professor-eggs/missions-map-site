import type { MapShapes } from "./draw-map.ts";
import { loadWorld } from "./load-world.ts";
import { mapShapes } from "./map-shapes.ts";

/**
 * Loads the world's outlines and turns them into the map's drawable layers.
 * @param load The fetch function to use.
 * @returns The layers.
 * @throws {Error} When the outlines fail to load or validate.
 */
async function loadShapes(load: typeof fetch): Promise<MapShapes> {
  const world = await loadWorld(load);
  return mapShapes(world);
}

export { loadShapes };
