import type { City } from "./city.ts";
import { readings, searchTexts } from "./search-words.ts";

/** A query word shorter than this must match exactly: one wrong letter in three is a guess. */
const MIN_NEAR_LENGTH = 4;
/** A query word this long may be the start of a longer word ("bogta" for Bogotá); a shorter
    one must be near a whole word, or "bern" would find Beirut. */
const MIN_START_LENGTH = 5;
/** Letters in a swapped pair. */
const PAIR = 2;

/**
 * How many leading letters two words share.
 * @param first One word.
 * @param second The other.
 * @returns The length of the shared start.
 */
function sharedStart(first: string, second: string): number {
  let index = 0;
  while (index < first.length && first[index] === second[index]) {
    index += 1;
  }
  return index;
}

/**
 * Whether two words are at most one edit apart: one letter changed, added or dropped, or two
 * neighbouring letters swapped.
 * @param first One word.
 * @param second The other.
 * @returns True within one edit.
 */
function oneEditApart(first: string, second: string): boolean {
  const start = sharedStart(first, second);
  const one = first.slice(start);
  const two = second.slice(start);
  const swapped = `${one.slice(1, PAIR)}${one.slice(0, 1)}${one.slice(PAIR)}` === two;
  return [
    one === two,
    one.slice(1) === two.slice(1),
    one === two.slice(1),
    one.slice(1) === two,
    swapped,
  ].includes(true);
}

/**
 * Whether a one-word query, four letters or more, is one typo away from a word in the city's
 * name, or, from five letters, from the start of one. Countries and labels are left out: a near country name is often another
 * country ("iceland" and Ireland). Only the search's "Did you mean" list uses this.
 * @param city The city.
 * @param needle The folded query words.
 * @returns True on a near spelling of the name.
 */
function nearName(city: City, needle: readonly string[]): boolean {
  const [word = ""] = needle;
  if (needle.length !== 1 || word.length < MIN_NEAR_LENGTH) {
    return false;
  }
  const starts = word.length >= MIN_START_LENGTH;
  return readings(searchTexts(city).name)
    .flat()
    .some(
      (candidate) =>
        oneEditApart(word, candidate) ||
        (starts &&
          [word.length - 1, word.length, word.length + 1].some((length) =>
            oneEditApart(word, candidate.slice(0, length)),
          )),
    );
}

export { nearName };
