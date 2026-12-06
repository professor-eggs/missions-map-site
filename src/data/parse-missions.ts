import type { Mission } from "@/domain/mission.ts";

import type { ProblemLog } from "./problem-log.ts";
import { rowReader } from "./row-reader.ts";
import { isMissionStatus, isMissionType } from "./vocabulary.ts";

/**
 * Parses mission rows. An unknown type or status is a problem, never silently shown.
 * @param rows The rows.
 * @param problems Where to record problems.
 * @returns The missions that parsed.
 */
function parseMissions(rows: readonly unknown[], problems: ProblemLog): readonly Mission[] {
  return rows.flatMap((row, index) => {
    const where = `missions row ${String(index + 1)}`;
    const read = rowReader(row, where, problems);
    const type = read.text("mission_type");
    const status = read.text("status");
    if (!isMissionType(type) || !isMissionStatus(status)) {
      problems.add(`${where}: unknown type ${type} or status ${status}`);
      return [];
    }
    const placeId = read.optionalText("google_place_id");
    const joint = read.optionalText("joint_mission");
    return [
      {
        cityId: read.text("city_id"),
        sourceId: read.text("source_id"),
        status,
        type,
        ...(placeId === "" ? {} : { googlePlaceId: placeId }),
        ...(joint === "" ? {} : { jointMission: joint }),
      },
    ];
  });
}

export { parseMissions };
