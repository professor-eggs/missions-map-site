import type { City } from "./city.ts";

/**
 * The name shown beside a city: its label if it has one, otherwise its country.
 * @param city The city.
 * @returns The label or the country name.
 */
function placeLabel(city: City): string {
  return city.label ?? city.countryName;
}

export { placeLabel };
