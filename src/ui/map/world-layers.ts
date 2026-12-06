import { merge, mesh } from "topojson-client";
import type { MultiPolygon, Polygon } from "topojson-specification";

import type { WorldLayers } from "./world-layers-data.ts";
import type { WorldTopology } from "./world-topology.ts";

/** Natural Earth ids (ISO 3166-1 numeric) the maps treat specially. */
const ANTARCTICA = "010";
const MOROCCO = "504";
const WESTERN_SAHARA = "732";

/**
 * Whether two shapes share a border the maps draw. The project refers only to Morocco
 * (2026-11-30); the maps follow that by drawing no border between Morocco
 * and Western Sahara (Xavier confirmed this map treatment on 2026-12-02; README, data
 * decisions).
 * @param left One shape's id.
 * @param right The other's id.
 * @returns True when the border between them is drawn.
 */
function isDrawnBorder(left: string, right: string): boolean {
  const pair = new Set([left, right]);
  return pair.size > 1 && !(pair.has(MOROCCO) && pair.has(WESTERN_SAHARA));
}

/**
 * Whether a shape is an area that land is merged from (world-atlas countries always are).
 * @param shape The shape.
 * @returns True for a polygon or multipolygon.
 */
function isArea(shape: Readonly<{ type: string | null }>): shape is Polygon | MultiPolygon {
  return shape.type === "Polygon" || shape.type === "MultiPolygon";
}

/**
 * The layers both maps draw: land, the borders between countries and coastlines. Antarctica
 * is left out, as on the moodboard.
 * @param world The topology, as a getter (it is a large mutable object).
 * @returns The layers.
 */
function worldLayers(world: () => WorldTopology): WorldLayers {
  const topology = world();
  const shown = topology.objects.countries.geometries.filter(
    (shape) => String(shape.id) !== ANTARCTICA,
  );
  const countries = { geometries: shown, type: "GeometryCollection" as const };
  return {
    borders: mesh(
      topology,
      countries,
      (left, right) => left !== right && isDrawnBorder(String(left.id), String(right.id)),
    ),
    coast: mesh(topology, countries, (left, right) => left === right),
    land: merge(
      topology,
      shown.filter((shape) => isArea(shape)),
    ),
  };
}

export { worldLayers };
