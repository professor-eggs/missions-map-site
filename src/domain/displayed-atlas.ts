import type { City } from "./city.ts";
import type { HiddenMissionType } from "./hidden-mission-types.ts";
import type { MissionType } from "./mission-type.ts";
import type { Mission } from "./mission.ts";
import type { Region } from "./region.ts";
import type { Source } from "./source.ts";

/**
 * A mission the site may show. The type itself rules out consulates and posts that are not
 * active, so code that hands a view a consulate or a closed mission does not compile.
 */
interface DisplayedMission extends Omit<Mission, "type" | "status"> {
  readonly type: Exclude<MissionType, HiddenMissionType>;
  readonly status: "active";
}

/** The public data set: what every view, export and agent tool works from. */
interface DisplayedAtlas {
  readonly regions: readonly Region[];
  readonly sources: readonly Source[];
  readonly cities: readonly City[];
  readonly missions: readonly DisplayedMission[];
  readonly updatedOn: string;
}

export type { DisplayedAtlas, DisplayedMission };
