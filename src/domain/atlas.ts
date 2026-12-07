import type { City } from "./city.ts";
import type { Mission } from "./mission.ts";
import type { Region } from "./region.ts";
import type { Source } from "./source.ts";

/**
 * The whole data set, as read from the database, hidden missions included. It never leaves the
 * data layer, which hands out `publishAtlas(atlas)` instead.
 */
interface Atlas {
  readonly regions: readonly Region[];
  readonly sources: readonly Source[];
  readonly cities: readonly City[];
  /** Every stored mission, consulates and closed posts included. */
  readonly missions: readonly Mission[];
  /** ISO 8601 date of the latest data change, for "Last updated". */
  readonly updatedOn: string;
}

export type { Atlas };
