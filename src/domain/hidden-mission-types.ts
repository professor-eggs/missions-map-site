import type { MissionType } from "./mission-type.ts";

/**
 * Types stored but not displayed until Xavier says otherwise. The same rule as the database's
 * `mission_presence` view (migrations/0002); change both together. The type below is derived
 * from this list, so the runtime check and the compile-time check cannot drift apart.
 */
const HIDDEN_MISSION_TYPES = [
  "consulate_general",
  "consulate",
] as const satisfies readonly MissionType[];

/** A mission type that is stored but never displayed. */
type HiddenMissionType = (typeof HIDDEN_MISSION_TYPES)[number];

export { HIDDEN_MISSION_TYPES };
export type { HiddenMissionType };
