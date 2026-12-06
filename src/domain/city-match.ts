import type { City } from "./city.ts";
import { readings, searchTexts } from "./search-words.ts";

/** Match qualities, best first: the whole text, its start, a later word; whole words first. */
const WHOLE_TEXT = 5;
const AT_START = 2;
const WHOLE_WORD = 1;
const ANY = 1;
/** A name match always beats the city typed with its country, which beats a country match. */
const COMBINED = WHOLE_TEXT + 1;
const NAME_BASE = COMBINED;

/**
 * How well the query matches a text from one word on: 0 unless the query words start
 * consecutive words of the text, in order; 5 when they are the whole text, word for word; else
 * 4 or 3 from its first word and 2 or 1 from a later one (the higher when the last query word
 * is a whole word).
 * @param words The folded words searched in.
 * @param needle The folded query words.
 * @param at The word the match starts at.
 * @returns The quality.
 */
function qualityAt(words: readonly string[], needle: readonly string[], at: number): number {
  const found = needle.map((_, offset) => words[at + offset] ?? "");
  if (!needle.every((word, offset) => found[offset]?.startsWith(word) === true)) {
    return 0;
  }
  if (at === 0 && words.length === needle.length && needle.join(" ") === found.join(" ")) {
    return WHOLE_TEXT;
  }
  return ANY + (at === 0 ? AT_START : 0) + (found.at(-1) === needle.at(-1) ? WHOLE_WORD : 0);
}

/**
 * How well the query matches one reading of a text: the best of its starting words.
 * @param words The folded words searched in.
 * @param needle The folded query words.
 * @returns The quality; 0 for no match.
 */
function quality(words: readonly string[], needle: readonly string[]): number {
  return Math.max(0, ...words.map((_, at) => qualityAt(words, needle, at)));
}

/**
 * How well the query matches a text, read either way.
 * @param text Any text.
 * @param needle The folded query words.
 * @returns The best quality; 0 for no match.
 */
function strength(text: string, needle: readonly string[]): number {
  return Math.max(...readings(text).map((words) => quality(words, needle)));
}

/**
 * How well a query matches a city, best first: its name (7 to 11), the city typed with its
 * country or label ("Bogotá, Colombia", 6), then its country or label alone (1 to 5). The
 * city with its country counts only when the query runs from one into the other. 0 is no match.
 * @param city The city.
 * @param needle The folded query words.
 * @returns The score.
 */
function cityMatch(city: City, needle: readonly string[]): number {
  const { name, places } = searchTexts(city);
  const named = strength(name, needle);
  if (named > 0) {
    return NAME_BASE + named;
  }
  const placed = Math.max(...places.map((place) => strength(place, needle)));
  if (placed > 0) {
    return placed;
  }
  const spans = places.some((place) => strength(`${name} ${place}`, needle) > 0);
  return spans ? COMBINED : 0;
}

export { cityMatch };
