import type { MissionStatus } from "./mission-status.ts";
import type { MissionType } from "./mission-type.ts";

/** One resident mission of a source in a host city, as stored. */
interface Mission {
  readonly sourceId: string;
  readonly cityId: string;
  readonly type: MissionType;
  readonly status: MissionStatus;
  /** This mission's Google place id, for its "Open in Google Maps" link; absent when unknown. */
  readonly googlePlaceId?: string;
  /** Tag of a shared embassy, such as "oecs-rabat"; absent for a mission of its own. */
  readonly jointMission?: string;
}

export type { Mission };
