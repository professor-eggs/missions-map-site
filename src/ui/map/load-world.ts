import worldUrl from "world-atlas/countries-50m.json?url";

import type { WorldPaths } from "./world-paths-data.ts";
import { worldPaths } from "./world-paths.ts";
import { isWorldTopology } from "./world-topology.ts";

/**
 * Fetches the Natural Earth 1:50m outlines (world-atlas, public domain) that the build
 * copies into the site's assets, and turns them into the map's layers.
 * @param load The fetch function to use.
 * @returns The layers.
 * @throws {Error} When the file is missing or not the expected topology.
 */
async function loadWorld(load: typeof fetch): Promise<WorldPaths> {
  const response = await load(worldUrl);
  if (!response.ok) {
    throw new Error(`The world outlines failed to load (status ${String(response.status)})`);
  }
  const world: unknown = await response.json();
  if (!isWorldTopology(world)) {
    throw new Error("The world outlines are not the expected topology");
  }
  return worldPaths(() => world);
}

export { loadWorld };
