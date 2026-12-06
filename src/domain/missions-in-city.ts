import type { DisplayedAtlas, DisplayedMission } from "./displayed-atlas.ts";
import type { Source } from "./source.ts";

/** One source's displayed diplomatic missions in a city, for the city card. */
interface CityMissions {
  readonly source: Source;
  readonly missions: readonly DisplayedMission[];
}

/**
 * The city card: every source with a displayed diplomatic mission in the city, in column order.
 * @param atlas The public data set.
 * @param cityId The city.
 * @returns One entry per source; empty for a city with none.
 */
function missionsInCity(atlas: DisplayedAtlas, cityId: string): readonly CityMissions[] {
  const here = atlas.missions.filter((mission) => mission.cityId === cityId);
  return atlas.sources
    .toSorted((left, right) => left.order - right.order)
    .map((source) => ({
      missions: here.filter((mission) => mission.sourceId === source.id),
      source,
    }))
    .filter((entry) => entry.missions.length > 0);
}

export type { CityMissions };
export { missionsInCity };
