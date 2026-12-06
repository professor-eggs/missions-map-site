import type { City } from "./city.ts";

/** A city in the search's suggestion list. */
interface RankedCity {
  readonly city: City;
  /** How many of the matrix's sources keep a diplomatic mission there. */
  readonly sourceCount: number;
}

/** The search's suggestions: real matches, or near spellings when nothing matches. */
interface CitySuggestions {
  readonly cities: readonly RankedCity[];
  /** True when nothing matched and the cities are near spellings, for "Did you mean". */
  readonly near: boolean;
  /** How many cities were found in all, before the list was cut to its limit. */
  readonly total: number;
}

export type { CitySuggestions, RankedCity };
