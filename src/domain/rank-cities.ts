import type { Matrix } from "./build-matrix.ts";
import { cityMatch } from "./city-match.ts";
import type { City } from "./city.ts";
import { nearName } from "./near-name.ts";
import type { CitySuggestions, RankedCity } from "./ranked-city.ts";
import { needleOf } from "./search-words.ts";

/**
 * The best cities by a score, then by how many sources keep a diplomatic mission there, then
 * in display order.
 * @param rows The matrix's cities with their source counts.
 * @param score A city's score; 0 leaves it out.
 * @returns All the cities that score, best first.
 */
function best(rows: readonly RankedCity[], score: (city: City) => number): readonly RankedCity[] {
  return rows
    .map((row) => ({ row, score: score(row.city) }))
    .filter((scored) => scored.score > 0)
    .toSorted(
      (left, right) => right.score - left.score || right.row.sourceCount - left.row.sourceCount,
    )
    .map((scored) => scored.row);
}

/**
 * The first suggestions, with how many cities there are in all.
 * @param cities Every city found, best first.
 * @param near Whether they are near spellings.
 * @param limit How many to suggest.
 * @returns The suggestions.
 */
function suggest(cities: readonly RankedCity[], near: boolean, limit: number): CitySuggestions {
  return { cities: cities.slice(0, limit), near, total: cities.length };
}

/**
 * The header search's suggestions. Name matches come before country matches, whole words
 * before word starts, and among equals the city more sources keep a diplomatic mission in. A
 * blank query suggests the cities with the most. Only when nothing matches does it offer near
 * spellings of city names, marked as such.
 * @param matrix The matrix.
 * @param query What the person typed.
 * @param limit How many suggestions at most.
 * @returns The suggestions.
 */
function rankCities(matrix: Matrix, query: string, limit: number): CitySuggestions {
  const needle = needleOf(query);
  const rows = matrix.groups
    .flatMap((group) => group.rows)
    .map((row) => ({ city: row.city, sourceCount: row.sourceIds.size }));
  if (needle.length === 0) {
    return suggest(
      best(rows, () => 1),
      false,
      limit,
    );
  }
  const matches = best(rows, (city) => cityMatch(city, needle));
  if (matches.length > 0) {
    return suggest(matches, false, limit);
  }
  return suggest(
    best(rows, (city) => (nearName(city, needle) ? 1 : 0)),
    true,
    limit,
  );
}

export { rankCities };
