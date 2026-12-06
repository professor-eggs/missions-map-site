import type { City } from "./city.ts";
import { compareCities } from "./compare-cities.ts";
import type { DisplayedAtlas } from "./displayed-atlas.ts";
import type { Region } from "./region.ts";
import type { Source } from "./source.ts";

/** One city row: which sources keep a displayed diplomatic mission there. */
interface MatrixRow {
  readonly city: City;
  readonly sourceIds: ReadonlySet<string>;
}

/** The rows of one region, cities A to Z. */
interface MatrixGroup {
  readonly region: Region;
  readonly rows: readonly MatrixRow[];
}

/** Cities by sources, as in the reviewed matrix. Only cities with a mission appear. */
interface Matrix {
  readonly sources: readonly Source[];
  readonly groups: readonly MatrixGroup[];
  /** Number of cities per source id. */
  readonly totals: ReadonlyMap<string, number>;
  /** Number of source and city pairs. */
  readonly total: number;
}

/**
 * Collects the sources with a displayed mission in each city. Two displayed missions of one
 * source in one city (a high commission and a permanent mission) are one tick.
 * @param atlas The public data set.
 * @returns Source ids by city id.
 */
function sourcesByCity(atlas: DisplayedAtlas): ReadonlyMap<string, ReadonlySet<string>> {
  const byCity = new Map<string, Set<string>>();
  for (const mission of atlas.missions) {
    const ids = byCity.get(mission.cityId) ?? new Set<string>();
    ids.add(mission.sourceId);
    byCity.set(mission.cityId, ids);
  }
  return byCity;
}

/**
 * Groups rows by region, regions and rows both in display order.
 * @param rows The rows, in any order.
 * @param regions Every region.
 * @returns Non-empty groups.
 */
function groupRows(rows: readonly MatrixRow[], regions: readonly Region[]): readonly MatrixGroup[] {
  return regions
    .toSorted((left, right) => left.order - right.order)
    .map((region) => ({
      region,
      rows: rows
        .filter((row) => row.city.regionId === region.id)
        .toSorted((left, right) => compareCities(left.city, right.city)),
    }))
    .filter((group) => group.rows.length > 0);
}

/**
 * Builds the matrix the table, the map and the export all show.
 * @param atlas The public data set.
 * @returns The matrix.
 */
function buildMatrix(atlas: DisplayedAtlas): Matrix {
  const byCity = sourcesByCity(atlas);
  const rows = atlas.cities.flatMap((city) => {
    const sourceIds = byCity.get(city.id);
    return sourceIds ? [{ city, sourceIds }] : [];
  });
  const totals = new Map<string, number>(atlas.sources.map((source) => [source.id, 0]));
  for (const row of rows) {
    for (const id of row.sourceIds) {
      totals.set(id, (totals.get(id) ?? 0) + 1);
    }
  }
  return {
    groups: groupRows(rows, atlas.regions),
    sources: atlas.sources.toSorted((left, right) => left.order - right.order),
    total: rows.reduce((sum, row) => sum + row.sourceIds.size, 0),
    totals,
  };
}

export type { Matrix };
export { buildMatrix };
