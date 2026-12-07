import type { Matrix } from "./build-matrix.ts";
import { cityMatch } from "./city-match.ts";
import type { City } from "./city.ts";
import { needleOf } from "./search-words.ts";

/**
 * City search: matches the start of words in the city name, its country or its label, or the
 * city followed by either ("Bogotá, Colombia"). Only cities the matrix shows can be found, so
 * a consulate-only city never appears.
 * @param matrix The matrix.
 * @param query What the person typed.
 * @returns Matching cities in display order; none for a blank query.
 */
function searchCities(matrix: Matrix, query: string): readonly City[] {
  const needle = needleOf(query);
  if (needle.length === 0) {
    return [];
  }
  return matrix.groups
    .flatMap((group) => group.rows)
    .map((row) => row.city)
    .filter((city) => cityMatch(city, needle) > 0);
}

export { searchCities };
