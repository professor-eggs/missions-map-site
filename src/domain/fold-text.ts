const APOSTROPHES = /[\u2018\u2019\u02BB\u02BC]/gu;
/** Letters that do not decompose into a base letter and an accent, with their plain forms. */
const PLAIN_LETTERS: ReadonlyMap<string, string> = new Map([
  ["æ", "ae"],
  ["đ", "d"],
  ["ı", "i"],
  ["ł", "l"],
  ["ø", "o"],
  ["œ", "oe"],
  ["ß", "ss"],
]);
const UNDECOMPOSED = /[æđıłøœß]/gu;

/**
 * Folds text for matching: lower case, accents removed (including letters such as ł and ø),
 * every apostrophe made straight. Apostrophes go first, because ʻ and ʼ count as diacritics.
 * @param text Any text.
 * @returns The folded text.
 */
function fold(text: string): string {
  return text
    .replaceAll(APOSTROPHES, "'")
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("en")
    .replaceAll(UNDECOMPOSED, (letter) => PLAIN_LETTERS.get(letter) ?? letter);
}

export { fold };
