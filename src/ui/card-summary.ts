import type { City } from "@/domain/city.ts";
import type { HomeCard } from "@/ui/home-card.ts";
import type { Messages } from "@/ui/i18n/messages.ts";

/** An open card's title and the line under it. */
interface CardSummary {
  readonly title: string;
  readonly sub: string;
}

/**
 * The line under a city's name: its row label, if any, then its country.
 * @param city The city.
 * @returns The line.
 */
function citySubtitle(city: City): string {
  return typeof city.label === "string" ? `${city.label} · ${city.countryName}` : city.countryName;
}

/**
 * The open card's title and the line under it, from the data: what the phone's card drawer
 * shows while the card is minimised.
 * @param card The open card.
 * @param messages The active catalogue.
 * @returns The title and the line under it (empty with no card open).
 */
function cardSummary(card: HomeCard, messages: Messages): CardSummary {
  if (card.kind === "city") {
    return { sub: citySubtitle(card.city), title: card.city.name };
  }
  if (card.kind === "country") {
    return { sub: messages.countryCities(card.cities.length), title: card.source.name };
  }
  return { sub: "", title: "" };
}

export type { CardSummary };
export { cardSummary, citySubtitle };
