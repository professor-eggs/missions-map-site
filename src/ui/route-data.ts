import type { DisplayedMissionType } from "@/domain/displayed-mission-types.ts";
import type { Selection } from "@/ui/selection-data.ts";

/**
 * A city card's "suggest a map location": whose diplomatic mission, in which city, and which
 * one, since a country can keep more than one there (an embassy and a permanent mission).
 */
interface MapLocationSuggestion {
  readonly sourceId: string;
  readonly cityId: string;
  readonly missionType: DisplayedMissionType;
}

/**
 * A page of the site, read from its URL. Every selection on the home page has its own URL, so
 * views can be shared and the Back button works (site spec, section 3).
 */
type Route =
  /** Home with its selection, and the globe in the map's place when `globe` is set. */
  | { readonly page: "home"; readonly selection: Selection; readonly globe?: true }
  /** About the site and the data. */
  | { readonly page: "about" }
  /** The corrections form, filled in for a map location when `suggest` is set. */
  | { readonly page: "corrections"; readonly suggest?: MapLocationSuggestion }
  /** The data's sources and licences, linked from the footer. */
  | { readonly page: "credits" }
  | { readonly page: "not-found" };

export type { Route };
