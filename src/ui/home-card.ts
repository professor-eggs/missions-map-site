import { citiesOfSource } from "@/domain/cities-of-source.ts";
import type { City } from "@/domain/city.ts";
import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { missionsInCity } from "@/domain/missions-in-city.ts";
import type { Source } from "@/domain/source.ts";
import type { HomeModel } from "@/ui/home-model.ts";
import type { Selection } from "@/ui/selection-data.ts";

/** An open city's card. */
interface CityCardData {
  readonly kind: "city";
  readonly city: City;
  readonly entries: ReturnType<typeof missionsInCity>;
}

/** An open country view's card. */
interface CountryCardData {
  readonly kind: "country";
  readonly source: Source;
  readonly cities: readonly City[];
}

/** The card that is open, if any. */
type HomeCard = CityCardData | CountryCardData | { readonly kind: "none" };

const NO_CARD: HomeCard = { kind: "none" };

/**
 * The card for what is open: a city's card wins over its country view, whose column stays
 * marked in the table.
 * @param model The page's lookups.
 * @param atlas The public data set.
 * @param selection What is open.
 * @returns The card.
 */
function homeCard(model: HomeModel, atlas: DisplayedAtlas, selection: Selection): HomeCard {
  const city = model.cities.get(selection.cityId ?? "")?.city;
  if (city) {
    return { city, entries: missionsInCity(atlas, city.id), kind: "city" };
  }
  const source = model.sources.get(selection.sourceId ?? "");
  if (source) {
    return { cities: citiesOfSource(model.matrix, source.id), kind: "country", source };
  }
  return NO_CARD;
}

/**
 * Names the open card, so a view can tell one card from the next.
 * @param card The open card.
 * @returns "city:<id>", "country:<id>", or "" when no card is open.
 */
function homeCardKey(card: HomeCard): string {
  if (card.kind === "city") {
    return `city:${card.city.id}`;
  }
  return card.kind === "country" ? `country:${card.source.id}` : "";
}

export type { HomeCard };
export { homeCard, homeCardKey };
