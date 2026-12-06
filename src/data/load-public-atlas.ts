import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import type { Problems } from "@/domain/problems.ts";
import { publishAtlas } from "@/domain/publish-atlas.ts";

import { ATLAS_QUERIES } from "./atlas-queries.ts";
import { parseAtlas } from "./parse-atlas.ts";
import type { SqlSource } from "./sql-source.ts";

/** The public atlas, or every problem that stops it being published. */
type Loaded = { readonly ok: true; readonly atlas: DisplayedAtlas } | Problems;

/**
 * Runs one query and returns its rows.
 * @param db The database.
 * @param sql The query.
 * @returns The rows.
 */
async function rowsOf(db: SqlSource, sql: string): Promise<readonly unknown[]> {
  const { results } = await db.prepare(sql).all();
  return results;
}

/**
 * The data layer's one entry point: reads the database, parses every row, validates the whole
 * set and returns only what the site may show. Nothing else leaves the data layer.
 * @param db The database.
 * @returns The public atlas, or the problems found.
 */
async function loadPublicAtlas(db: SqlSource): Promise<Loaded> {
  const [regions, sources, cities, missions, updatedOn] = await Promise.all([
    rowsOf(db, ATLAS_QUERIES.regions),
    rowsOf(db, ATLAS_QUERIES.sources),
    rowsOf(db, ATLAS_QUERIES.cities),
    rowsOf(db, ATLAS_QUERIES.missions),
    rowsOf(db, ATLAS_QUERIES.updatedOn),
  ]);
  const parsed = parseAtlas({ cities, missions, regions, sources, updatedOn });
  return parsed.ok ? publishAtlas(parsed.atlas) : parsed;
}

export { loadPublicAtlas };
