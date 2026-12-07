import type { City } from "@/domain/city.ts";
import type { Region } from "@/domain/region.ts";
import type { Source } from "@/domain/source.ts";

import type { ProblemLog } from "./problem-log.ts";
import { rowReader } from "./row-reader.ts";
import { isSourceKind } from "./vocabulary.ts";

/**
 * Parses region rows.
 * @param rows The rows.
 * @param problems Where to record problems.
 * @returns The regions.
 */
function parseRegions(rows: readonly unknown[], problems: ProblemLog): readonly Region[] {
  return rows.map((row, index) => {
    const read = rowReader(row, `regions row ${String(index + 1)}`, problems);
    return { id: read.text("id"), name: read.text("name"), order: read.number("sort_order") };
  });
}

/**
 * Parses source rows; a state's capital comes from its country's is_capital city.
 * @param rows The rows.
 * @param problems Where to record problems.
 * @returns The sources.
 */
function parseSources(rows: readonly unknown[], problems: ProblemLog): readonly Source[] {
  return rows.map((row, index) => {
    const read = rowReader(row, `source_states row ${String(index + 1)}`, problems);
    const kind = read.text("kind");
    if (!isSourceKind(kind)) {
      problems.add(`source_states row ${String(index + 1)}: unknown kind ${kind}`);
    }
    const capitalName = read.optionalText("capital_name");
    const capital = {
      lat: read.optionalNumber("capital_lat"),
      lng: read.optionalNumber("capital_lng"),
      name: capitalName,
    };
    return {
      id: read.text("id"),
      kind: isSourceKind(kind) ? kind : "state",
      ...(capitalName === "" ? {} : { capital }),
      name: read.text("name"),
      order: read.number("sort_order"),
      shortName: read.text("short_name"),
    };
  });
}

/**
 * Parses city rows, with the country's name and region and the row label resolved.
 * @param rows The rows.
 * @param problems Where to record problems.
 * @returns The cities.
 */
function parseCities(rows: readonly unknown[], problems: ProblemLog): readonly City[] {
  return rows.map((row, index) => {
    const read = rowReader(row, `cities row ${String(index + 1)}`, problems);
    const label = read.optionalText("label");
    const labelOrganization = read.optionalText("label_organization_id");
    if (labelOrganization !== "" && label === "") {
      problems.add(
        `cities row ${String(index + 1)}: label organisation ${labelOrganization} has no location there`,
      );
    }
    return {
      countryIso3: read.text("country_iso3"),
      countryName: read.text("country_name"),
      id: read.text("id"),
      lat: read.number("lat"),
      lng: read.number("lng"),
      name: read.text("name"),
      regionId: read.text("region_id"),
      ...(label === "" ? {} : { label }),
    };
  });
}

export { parseCities, parseRegions, parseSources };
