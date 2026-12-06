import type { DisplayedMission } from "./displayed-atlas.ts";
import { HIDDEN_MISSION_TYPES } from "./hidden-mission-types.ts";
import type { Mission } from "./mission.ts";

/** Every hidden type, from the same list the `HiddenMissionType` union is derived from. */
const HIDDEN_TYPES: ReadonlySet<string> = new Set(HIDDEN_MISSION_TYPES);

/** The two fields that decide whether a mission is shown. */
type Shown = Pick<DisplayedMission, "status" | "type">;

/**
 * Whether a mission may appear on the site: active, and not a consulate. The one place this
 * rule lives; validation, publishing and the data date all ask it.
 * @param mission The mission, or any row with its type and status.
 * @returns True, narrowing it, for an active non-consulate.
 */
function isDisplayed<Row extends Pick<Mission, "status" | "type">>(
  mission: Row,
): mission is Row & Shown {
  return mission.status === "active" && !HIDDEN_TYPES.has(mission.type);
}

export { isDisplayed };
