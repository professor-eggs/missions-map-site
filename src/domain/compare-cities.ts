import type { City } from "./city.ts";

/**
 * Orders cities within a region: A to Z by name (English collation), then by id so the order
 * is stable for two cities that share a name.
 * @param left One city.
 * @param right The other city.
 * @returns Negative if `left` comes first, positive if `right` does, zero if tied.
 */
function compareCities(left: City, right: City): number {
  return left.name.localeCompare(right.name, "en") || left.id.localeCompare(right.id, "en");
}

export { compareCities };
