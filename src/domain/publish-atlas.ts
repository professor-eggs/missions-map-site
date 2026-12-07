import type { Atlas } from "./atlas.ts";
import type { City } from "./city.ts";
import type { DisplayedAtlas, DisplayedMission } from "./displayed-atlas.ts";
import { isDisplayed } from "./is-displayed.ts";
import type { Problems } from "./problems.ts";
import type { Source } from "./source.ts";
import { validateAtlas } from "./validate-atlas.ts";

/** The result of publishing: the public data set, or every problem that stops it. */
type Published = { readonly ok: true; readonly atlas: DisplayedAtlas } | Problems;

/**
 * Finds labelled city rows that show a mission not accredited to the label's organisation. The
 * row label sits on the city, so it is only true while every post shown there is a permanent
 * mission (OPEN_QUESTIONS.md in the private data repository, "Row labels and accreditation").
 * @param cities The public cities.
 * @param missions The displayed missions.
 * @returns The problems found.
 */
function mislabelledRows(
  cities: readonly City[],
  missions: readonly DisplayedMission[],
): readonly string[] {
  const labelled = new Set(
    cities.filter((city) => typeof city.label === "string").map((city) => city.id),
  );
  return missions
    .filter((mission) => labelled.has(mission.cityId) && mission.type !== "permanent_mission")
    .map(
      (mission) =>
        `City ${mission.cityId} is labelled with an organisation but shows a ${mission.type} of ${mission.sourceId}`,
    );
}

/**
 * Copies only the public fields of a displayed mission, so a field the data layer adds later
 * (notes, evidence) cannot reach the public set by accident.
 * @param mission A displayed mission.
 * @returns A fresh object with the public fields.
 */
function publicMission(mission: DisplayedMission): DisplayedMission {
  return {
    cityId: mission.cityId,
    sourceId: mission.sourceId,
    status: mission.status,
    type: mission.type,
    ...(typeof mission.googlePlaceId === "string" ? { googlePlaceId: mission.googlePlaceId } : {}),
    ...(typeof mission.jointMission === "string" ? { jointMission: mission.jointMission } : {}),
  };
}

/**
 * Copies only the public fields of a city.
 * @param city A city.
 * @returns A fresh object with the public fields.
 */
function publicCity(city: City): City {
  return {
    countryIso3: city.countryIso3,
    countryName: city.countryName,
    id: city.id,
    lat: city.lat,
    lng: city.lng,
    name: city.name,
    regionId: city.regionId,
    ...(typeof city.label === "string" ? { label: city.label } : {}),
  };
}

/**
 * Copies a source field by field, so nothing the domain does not know about reaches the site.
 * @param source The source.
 * @returns The public copy.
 */
function publicSource(source: Source): Source {
  return {
    id: source.id,
    kind: source.kind,
    name: source.name,
    order: source.order,
    shortName: source.shortName,
    ...(source.capital
      ? { capital: { lat: source.capital.lat, lng: source.capital.lng, name: source.capital.name } }
      : {}),
  };
}

/**
 * The one way to get the public data set: validate the full data set, then remove hidden
 * missions and the cities left with none (a consulate-only city is not public either). The
 * Worker runs it when it reads the database, and the browser runs it again on what it receives.
 * @param atlas The full data set, hidden missions included.
 * @returns The public data set, or the problems found.
 */
function publishAtlas(atlas: Atlas): Published {
  const problems = validateAtlas(atlas);
  if (problems.length > 0) {
    return { ok: false, problems };
  }
  const missions = atlas.missions
    .filter((mission) => isDisplayed(mission))
    .map((mission) => publicMission(mission));
  const hosts = new Set(missions.map((mission) => mission.cityId));
  const cities = atlas.cities.filter((city) => hosts.has(city.id)).map((city) => publicCity(city));
  const mislabelled = mislabelledRows(cities, missions);
  if (mislabelled.length > 0) {
    return { ok: false, problems: mislabelled };
  }
  return {
    atlas: {
      cities,
      missions,
      regions: atlas.regions,
      sources: atlas.sources.map((source) => publicSource(source)),
      updatedOn: atlas.updatedOn,
    },
    ok: true,
  };
}

export { publishAtlas };
