import type { City } from "./city.ts";
import { fold } from "./fold-text.ts";

const SEPARATORS = /[\s,.()'-]+/u;
const ELIDED = /['.]/gu;

/** The texts a city can be found by: its name, then its country and its label. */
interface SearchTexts {
  readonly name: string;
  readonly places: readonly string[];
}

/**
 * The texts a city can be found by. Exact matches and near spellings both read them here.
 * @param city The city.
 * @returns Its name, and its country and label.
 */
function searchTexts(city: City): SearchTexts {
  return { name: city.name, places: [city.countryName, city.label ?? ""] };
}

/**
 * Splits folded text into words.
 * @param text Folded text.
 * @returns The words.
 */
function split(text: string): readonly string[] {
  return text.split(SEPARATORS).filter((word) => word !== "");
}

/**
 * The ways a text can be read as words: split at its punctuation ("d", "ivoire"), and with
 * apostrophes and full stops dropped ("dc", "johns", "ndjamena"), so a query typed either way
 * finds it.
 * @param text Any text.
 * @returns Two word lists.
 */
function readings(text: string): readonly (readonly string[])[] {
  const folded = fold(text);
  return [split(folded), split(folded.replaceAll(ELIDED, ""))];
}

/**
 * The query as folded words, read one way only: full stops and apostrophes dropped ("d.c."
 * becomes "dc"), so an abbreviation cannot split into letters that match unrelated words.
 * @param query What the person typed.
 * @returns The words; none for a blank query.
 */
function needleOf(query: string): readonly string[] {
  return split(fold(query).replaceAll(ELIDED, ""));
}

export { needleOf, readings, searchTexts };
