import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import type { DisplayedMissionType } from "@/domain/displayed-mission-types.ts";
import type { Messages } from "@/ui/i18n/messages.ts";
import type { Route } from "@/ui/route-data.ts";

/** What the corrections form is about: a shown mission's map location, or (label empty) anything. */
interface FormTopic {
  readonly sourceId: string;
  readonly cityId: string;
  readonly missionType: DisplayedMissionType | "";
  /** "Map location: Jamaica in Ottawa", or empty for a general correction. */
  readonly label: string;
}

/** A general correction, about nothing in particular. */
const GENERAL: FormTopic = { cityId: "", label: "", missionType: "", sourceId: "" };

/**
 * The form's topic for a corrections page URL: a map location only when the data shows that
 * source's mission of that type in that city, with both names from the data; otherwise a general
 * correction, so a hand-edited URL can never put a name on the form that the site does not
 * show. When the source has more than one diplomatic mission there, the label names which, as
 * the city card does.
 * @param route The route; only the corrections page's carries a suggestion.
 * @param atlas The public data.
 * @param messages The site's words.
 * @returns The topic.
 */
function formTopic(route: Route, atlas: DisplayedAtlas, messages: Messages): FormTopic {
  if (route.page !== "corrections" || !route.suggest) {
    return GENERAL;
  }
  const { cityId, missionType, sourceId } = route.suggest;
  const source = atlas.sources.find((candidate) => candidate.id === sourceId);
  const city = atlas.cities.find((candidate) => candidate.id === cityId);
  const there = atlas.missions.filter(
    (mission) => mission.sourceId === sourceId && mission.cityId === cityId,
  );
  if (!source || !city || !there.some((mission) => mission.type === missionType)) {
    return GENERAL;
  }
  const kind = there.length > 1 ? messages.missionKind(missionType) : "";
  return {
    cityId,
    label: messages.correctionForm.mapLocationTopic(source.name, city.name, kind),
    missionType,
    sourceId,
  };
}

export type { FormTopic };
export { formTopic };
