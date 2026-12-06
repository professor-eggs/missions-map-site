import type { City } from "./city.ts";
import type { DisplayedMission } from "./displayed-atlas.ts";
import type { MissionType } from "./mission-type.ts";
import type { Source } from "./source.ts";

const SEARCH = "https://www.google.com/maps/search/";

/**
 * How a mission of each type is named, for the search text. English, because it is what
 * Google's listings use, not text shown on the site.
 */
const TITLES: ReadonlyMap<MissionType, string> = new Map<MissionType, string>([
  ["embassy", "Embassy"],
  ["high_commission", "High Commission"],
  ["permanent_mission", "Permanent Mission"],
]);

/**
 * Builds a Google Maps search link. The site never embeds Google Maps; it only links out.
 * @param query The search text.
 * @param placeId A Google place id that pins the exact place, if known.
 * @returns The URL.
 */
function searchUrl(query: string, placeId?: string): string {
  const url = new URL(SEARCH);
  url.searchParams.set("api", "1");
  url.searchParams.set("query", query);
  if (typeof placeId === "string" && placeId !== "") {
    url.searchParams.set("query_place_id", placeId);
  }
  return url.toString();
}

/**
 * What Google Maps searches for to find one diplomatic mission, also shown on the city card
 * before the visitor follows the link.
 * @param source Whose mission it is.
 * @param city Where it is.
 * @param mission The mission.
 * @returns The search text, such as "Permanent Mission of Belize, Geneva, Switzerland".
 */
function missionSearchText(source: Source, city: City, mission: DisplayedMission): string {
  const title = TITLES.get(mission.type);
  const missionName =
    typeof title === "string" ? `${title} of ${source.name}` : `${source.name} diplomatic mission`;
  return `${missionName}, ${city.name}, ${city.countryName}`;
}

/** A displayed mission with a Google place id, the only kind that gets a Maps link. */
type PinnedMission = DisplayedMission & { readonly googlePlaceId: string };

/**
 * Whether a mission has a Google place id. Only a verified place id makes a Maps link: a
 * search by name alone lets Google guess, and the 2026-12-04 link check found every such guess
 * wrong (Dominica's embassy landing on the Dominican Republic's). A mission without one offers
 * a correction instead (Xavier, 2026-12-04).
 * @param mission The mission.
 * @returns True when it has a non-blank place id.
 */
function isPinned(mission: DisplayedMission): mission is PinnedMission {
  return typeof mission.googlePlaceId === "string" && mission.googlePlaceId.trim() !== "";
}

/**
 * The link for one diplomatic mission: Google opens the pinned place, and the text ("Permanent
 * Mission of Belize, Geneva, Switzerland") names it by mission type.
 * @param source Whose mission it is.
 * @param city Where it is.
 * @param mission The mission. Only a pinned, displayed one is accepted, so a consulate or a
 *   guess is never linked.
 * @returns The URL.
 */
function missionMapsUrl(source: Source, city: City, mission: PinnedMission): string {
  return searchUrl(missionSearchText(source, city, mission), mission.googlePlaceId);
}

/**
 * The link for a city. Uses the real country name, never a row label such as "United Nations".
 * @param city The city.
 * @returns The URL.
 */
function cityMapsUrl(city: City): string {
  return searchUrl(`${city.name}, ${city.countryName}`);
}

export { cityMapsUrl, isPinned, missionMapsUrl, missionSearchText };
