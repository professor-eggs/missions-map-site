import type { MissionStatus } from "@/domain/mission-status.ts";
import type { MissionType } from "@/domain/mission-type.ts";
import type { Source } from "@/domain/source.ts";

/** Every mission type, checked against the domain type in both directions. */
const MISSION_TYPES: Readonly<Record<MissionType, true>> = {
  consulate: true,
  consulate_general: true,
  embassy: true,
  high_commission: true,
  other: true,
  permanent_mission: true,
  unspecified: true,
};

/** Every mission status. */
const MISSION_STATUSES: Readonly<Record<MissionStatus, true>> = {
  active: true,
  closed: true,
  temporarily_closed: true,
};

/** Every kind of source. */
const SOURCE_KINDS: Readonly<Record<Source["kind"], true>> = {
  organization: true,
  state: true,
};

/**
 * Whether a text is a known mission type.
 * @param value The text from the database.
 * @returns True, narrowing it, for a known type.
 */
function isMissionType(value: string): value is MissionType {
  return Object.hasOwn(MISSION_TYPES, value);
}

/**
 * Whether a text is a known mission status.
 * @param value The text from the database.
 * @returns True, narrowing it, for a known status.
 */
function isMissionStatus(value: string): value is MissionStatus {
  return Object.hasOwn(MISSION_STATUSES, value);
}

/**
 * Whether a text is a known source kind.
 * @param value The text from the database.
 * @returns True, narrowing it, for a known kind.
 */
function isSourceKind(value: string): value is Source["kind"] {
  return Object.hasOwn(SOURCE_KINDS, value);
}

export { isMissionStatus, isMissionType, isSourceKind };
