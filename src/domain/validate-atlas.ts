import type { Atlas } from "./atlas.ts";
import { findDuplicateIds } from "./find-duplicate-ids.ts";
import { findDuplicateOrders } from "./find-duplicate-orders.ts";
import { findIdFormatProblems } from "./find-id-format-problems.ts";
import { isDisplayed } from "./is-displayed.ts";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/u;
const ISO_DATE_LENGTH = 10;
const MAX_LAT = 90;
const MAX_LNG = 180;

/**
 * Whether a WGS84 latitude and longitude are real numbers in range.
 * @param lat Latitude in decimal degrees.
 * @param lng Longitude in decimal degrees.
 * @returns True when both are finite and in range.
 */
function isOnGlobe(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= MAX_LAT &&
    Math.abs(lng) <= MAX_LNG
  );
}

/**
 * Finds missions that name an unknown source or city, or repeat one already stored.
 * @param atlas The data set.
 * @returns The problems found.
 */
function missionProblems(atlas: Atlas): readonly string[] {
  const sources = new Set(atlas.sources.map((source) => source.id));
  const cities = new Set(atlas.cities.map((city) => city.id));
  const seen = new Set<string>();
  return atlas.missions.flatMap((mission) => {
    const key = `${mission.sourceId} ${mission.cityId} ${mission.type}`;
    const problems = [
      ...(sources.has(mission.sourceId)
        ? []
        : [`Mission names an unknown source: ${mission.sourceId}`]),
      ...(cities.has(mission.cityId) ? [] : [`Mission names an unknown city: ${mission.cityId}`]),
      ...(seen.has(key) ? [`Duplicate mission: ${key}`] : []),
    ];
    seen.add(key);
    return problems;
  });
}

/**
 * Finds a source with an `unspecified` mission and a typed one in the same city: the same post
 * stored twice, which the city card would list twice. Only displayed missions count: a hidden
 * consulate or a closed post beside an `unspecified` one is a different post, not a copy.
 * @param atlas The data set.
 * @returns The problems found.
 */
function unspecifiedBesideTyped(atlas: Atlas): readonly string[] {
  const shown = atlas.missions.filter((mission) => isDisplayed(mission));
  const unspecified = new Set(
    shown
      .filter((mission) => mission.type === "unspecified")
      .map((mission) => `${mission.sourceId} ${mission.cityId}`),
  );
  const typed = new Set(
    shown
      .filter((mission) => mission.type !== "unspecified")
      .map((mission) => `${mission.sourceId} ${mission.cityId}`),
  );
  return [...unspecified]
    .filter((pair) => typed.has(pair))
    .map((pair) => `Mission stored both unspecified and typed: ${pair}`);
}

/**
 * Groups one field of the joint missions by joint tag.
 * @param atlas The data set.
 * @param field Which field to collect: the holding source or the city.
 * @returns The distinct values of that field per tag.
 */
function byJointTag(
  atlas: Atlas,
  field: "sourceId" | "cityId",
): ReadonlyMap<string, ReadonlySet<string>> {
  const groups = new Map<string, Set<string>>();
  for (const mission of atlas.missions) {
    if (typeof mission.jointMission === "string" && mission.jointMission !== "") {
      const values = groups.get(mission.jointMission) ?? new Set<string>();
      groups.set(mission.jointMission, values.add(mission[field]));
    }
  }
  return groups;
}

/**
 * Finds joint missions held the wrong way. A shared embassy (such as the OECS one in Rabat)
 * belongs to the organisation only, never to each member state (2026-12-01),
 * so a joint tag must sit on one organisation's mission, in one city, and on nothing else.
 * @param atlas The data set.
 * @returns The problems found.
 */
function jointProblems(atlas: Atlas): readonly string[] {
  const organizations = new Set(
    atlas.sources.filter((source) => source.kind === "organization").map((source) => source.id),
  );
  const notOrganization = atlas.missions
    .filter(
      (mission) =>
        typeof mission.jointMission === "string" &&
        mission.jointMission !== "" &&
        !organizations.has(mission.sourceId),
    )
    .map(
      (mission) =>
        `Joint mission ${String(mission.jointMission)} is held by ${mission.sourceId}, not an organisation`,
    );
  const spread = [...byJointTag(atlas, "cityId")]
    .filter(([, cities]) => cities.size > 1)
    .map(
      ([tag, cities]) => `Joint mission ${tag} is in more than one city: ${[...cities].join(", ")}`,
    );
  const shared = [...byJointTag(atlas, "sourceId")]
    .filter(([, sources]) => sources.size > 1)
    .map(
      ([tag, sources]) =>
        `Joint mission ${tag} is held by more than one source: ${[...sources].join(", ")}`,
    );
  return [...notOrganization, ...spread, ...shared];
}

/**
 * Finds cities in an unknown region or off the globe, and countries split across regions.
 * @param atlas The data set.
 * @returns The problems found.
 */
function cityProblems(atlas: Atlas): readonly string[] {
  const regions = new Set(atlas.regions.map((region) => region.id));
  const regionOfCountry = new Map<string, string>();
  return atlas.cities.flatMap((city) => {
    const problems: string[] = [];
    if (!isOnGlobe(city.lat, city.lng)) {
      problems.push(
        `City ${city.id} has coordinates off the globe: ${String(city.lat)}, ${String(city.lng)}`,
      );
    }
    if (!regions.has(city.regionId)) {
      problems.push(`City ${city.id} names an unknown region: ${city.regionId}`);
    }
    const countryRegion = regionOfCountry.get(city.countryIso3) ?? city.regionId;
    if (countryRegion !== city.regionId) {
      problems.push(
        `City ${city.id} is in ${city.regionId}, but ${city.countryIso3} is in ${countryRegion}`,
      );
    }
    regionOfCountry.set(city.countryIso3, countryRegion);
    return problems;
  });
}

/**
 * Every state needs a capital on the globe, because the country view centres on it;
 * an organisation must not have one, since none is stored for it.
 * @param atlas The full data set.
 * @returns One message per problem.
 */
function sourceProblems(atlas: Atlas): readonly string[] {
  return atlas.sources.flatMap((source) => {
    const { capital } = source;
    if (source.kind === "organization") {
      return capital ? [`Organisation ${source.id} has a capital`] : [];
    }
    if (!capital) {
      return [`State ${source.id} has no capital`];
    }
    if (Number.isNaN(capital.lat) || Number.isNaN(capital.lng)) {
      return [`State ${source.id} has a capital with no coordinates`];
    }
    return isOnGlobe(capital.lat, capital.lng)
      ? []
      : [
          `State ${source.id} has a capital off the globe: ${String(capital.lat)}, ${String(capital.lng)}`,
        ];
  });
}

/**
 * Whether a text is a real calendar date in ISO 8601 form (YYYY-MM-DD).
 * @param text The text.
 * @returns True for a real date.
 */
function isIsoDate(text: string): boolean {
  const date = new Date(`${text}T00:00:00Z`);
  return (
    ISO_DATE.test(text) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, ISO_DATE_LENGTH) === text
  );
}

/**
 * Checks the invariants every view relies on, once, where the data is loaded. Reports every
 * problem at once rather than stopping at the first.
 * @param atlas The data set.
 * @returns The problems found; empty when the atlas is sound.
 */
function validateAtlas(atlas: Atlas): readonly string[] {
  return [
    ...findDuplicateIds(atlas.regions, "region"),
    ...findDuplicateIds(atlas.sources, "source"),
    ...findDuplicateIds(atlas.cities, "city"),
    ...findIdFormatProblems(atlas.regions, "region"),
    ...findIdFormatProblems(atlas.sources, "source"),
    ...findIdFormatProblems(atlas.cities, "city"),
    ...findDuplicateOrders(atlas.regions, "Region"),
    ...findDuplicateOrders(atlas.sources, "Source"),
    ...cityProblems(atlas),
    ...sourceProblems(atlas),
    ...missionProblems(atlas),
    ...unspecifiedBesideTyped(atlas),
    ...jointProblems(atlas),
    ...(isIsoDate(atlas.updatedOn) ? [] : [`updatedOn is not an ISO date: ${atlas.updatedOn}`]),
  ];
}

export { validateAtlas };
