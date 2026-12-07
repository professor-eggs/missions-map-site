import type { City } from "@/domain/city.ts";
import type { DisplayedMission } from "@/domain/displayed-atlas.ts";
import { isPinned, missionMapsUrl, missionSearchText } from "@/domain/google-maps-url.ts";
import type { Source } from "@/domain/source.ts";

/** A row that links to its diplomatic mission in Google Maps. */
interface MapsLink {
  readonly kind: "maps";
  readonly url: string;
  /** What Google Maps will search for, previewed on the card before the visitor follows it. */
  readonly query: string;
}

/** A row with no verified place: it asks visitors to suggest one instead. */
interface SuggestLink {
  readonly kind: "suggest";
  /** The diplomatic mission, named as the Maps search would name it. */
  readonly query: string;
}

/** What one row of a city card links to. */
type MissionLink = MapsLink | SuggestLink;

/**
 * What one diplomatic mission's row on a city card links to: Google Maps when the mission has
 * a verified place, otherwise the correction section, so the card never sends a visitor to
 * Google's guess (Xavier, 2026-12-04).
 * @param source Whose mission it is.
 * @param mission The mission.
 * @param city The city.
 * @returns The link.
 */
function missionLink(source: Source, mission: DisplayedMission, city: City): MissionLink {
  const query = missionSearchText(source, city, mission);
  return isPinned(mission)
    ? { kind: "maps", query, url: missionMapsUrl(source, city, mission) }
    : { kind: "suggest", query };
}

/**
 * The link when it goes to Google Maps, for a `Show` that renders the Maps row.
 * @param link The row's link.
 * @returns The Maps link, or false for a suggestion.
 */
function asMapsLink(link: MissionLink): MapsLink | false {
  return link.kind === "maps" && link;
}

export { asMapsLink, missionLink };
export type { MissionLink };
