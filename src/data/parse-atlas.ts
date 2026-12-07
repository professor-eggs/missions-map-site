import type { Atlas } from "@/domain/atlas.ts";
import type { Problems } from "@/domain/problems.ts";

import type { AtlasRows } from "./atlas-rows.ts";
import { parseMissions } from "./parse-missions.ts";
import { parseCities, parseRegions, parseSources } from "./parse-reference-rows.ts";
import { parseUpdatedOn } from "./parse-updated-on.ts";
import type { ProblemLog } from "./problem-log.ts";

/** The result of parsing: the full atlas, or every problem found in the rows. */
type Parsed = { readonly ok: true; readonly atlas: Atlas } | Problems;

/**
 * Turns the raw query rows into the domain's full atlas, checking every field's type.
 * @param rows The rows of each atlas query.
 * @returns The atlas, or the problems found.
 */
function parseAtlas(rows: AtlasRows): Parsed {
  const found: string[] = [];
  const problems: ProblemLog = {
    add(problem: string): void {
      found.push(problem);
    },
  };
  const atlas: Atlas = {
    cities: parseCities(rows.cities, problems),
    missions: parseMissions(rows.missions, problems),
    regions: parseRegions(rows.regions, problems),
    sources: parseSources(rows.sources, problems),
    updatedOn: parseUpdatedOn(rows.updatedOn, problems),
  };
  return found.length > 0 ? { ok: false, problems: found } : { atlas, ok: true };
}

export { parseAtlas };
