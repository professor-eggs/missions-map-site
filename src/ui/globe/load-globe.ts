import worldUrl from "world-atlas/countries-110m.json?url";

import type { WorldLayers } from "@/ui/map/world-layers-data.ts";
import { worldLayers } from "@/ui/map/world-layers.ts";
import { isWorldTopology } from "@/ui/map/world-topology.ts";

/** Outlines already asked for, by fetch function, so switching to the globe again is instant. */
const LOADED = new WeakMap<typeof fetch, Promise<WorldLayers>>();

/**
 * Fetches the Natural Earth 1:110m outlines (world-atlas, public domain) for the globe. The
 * globe shows the whole world at once, so the coarser file draws faster and looks the same.
 * @param load The fetch function to use.
 * @returns The layers.
 * @throws {Error} When the file is missing or not the expected topology.
 */
async function fetchGlobe(load: typeof fetch): Promise<WorldLayers> {
  const response = await load(worldUrl);
  if (!response.ok) {
    throw new Error(`The globe outlines failed to load (status ${String(response.status)})`);
  }
  const world: unknown = await response.json();
  if (!isWorldTopology(world)) {
    throw new Error("The globe outlines are not the expected topology");
  }
  return worldLayers(() => world);
}

/**
 * The globe's outlines, fetched once per fetch function; a failed fetch is forgotten, so the
 * next switch to the globe tries again.
 * @param load The fetch function to use.
 * @returns The layers.
 */
async function loadGlobe(load: typeof fetch): Promise<WorldLayers> {
  const pending = LOADED.get(load) ?? fetchGlobe(load);
  LOADED.set(load, pending);
  try {
    return await pending;
  } catch (error) {
    if (LOADED.get(load) === pending) {
      LOADED.delete(load);
    }
    throw error;
  }
}

export { loadGlobe };
