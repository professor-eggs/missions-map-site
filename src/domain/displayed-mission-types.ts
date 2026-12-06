import type { HiddenMissionType } from "./hidden-mission-types.ts";
import type { MissionType } from "./mission-type.ts";

/** A mission type the site shows. */
type DisplayedMissionType = Exclude<MissionType, HiddenMissionType>;

/**
 * Every mission type the site shows, for checks at run time (a URL or a posted correction).
 * `satisfies` keeps it to displayed types; the test beside it checks none is missing.
 */
const DISPLAYED_MISSION_TYPES = [
  "unspecified",
  "embassy",
  "high_commission",
  "permanent_mission",
  "other",
] as const satisfies readonly DisplayedMissionType[];

/**
 * The displayed mission type text names, if it names one.
 * @param text The text.
 * @returns The type, or empty.
 */
function displayedMissionType(text: string): DisplayedMissionType | "" {
  return DISPLAYED_MISSION_TYPES.find((type) => type === text) ?? "";
}

export type { DisplayedMissionType };
export { DISPLAYED_MISSION_TYPES, displayedMissionType };
