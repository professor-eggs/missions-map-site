import type { Correction } from "./correction.ts";
import type { DisplayedAtlas } from "./displayed-atlas.ts";

/** Which diplomatic mission a map-location correction is about. */
type MissionRef = Pick<Correction, "sourceId" | "cityId" | "missionType">;

/**
 * Whether the site shows this source's diplomatic mission of this type in this city, so a
 * correction can only be about a map location a visitor could have seen.
 * @param atlas The public data.
 * @param mission The source, city and mission type.
 * @returns True when the public data has that mission.
 */
function showsMission(atlas: DisplayedAtlas, mission: MissionRef): boolean {
  return atlas.missions.some(
    (shown) =>
      shown.sourceId === mission.sourceId &&
      shown.cityId === mission.cityId &&
      shown.type === mission.missionType,
  );
}

export type { MissionRef };
export { showsMission };
