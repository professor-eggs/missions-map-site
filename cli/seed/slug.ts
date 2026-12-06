/** Combining diacritical marks, which NFD splits off accented letters. */
const DIACRITICS = /[̀-ͯ]/gu;
const NOT_ALPHANUMERIC = /[^a-z0-9]+/gu;
const EDGE_DASHES = /^-|-$/gu;

/**
 * Turns a name into a lowercase ASCII slug: "Bogotá" becomes "bogota".
 * @param name Any place name.
 * @returns The slug.
 */
function slug(name: string): string {
  return name
    .normalize("NFD")
    .replaceAll(DIACRITICS, "")
    .toLowerCase()
    .replaceAll(NOT_ALPHANUMERIC, "-")
    .replaceAll(EDGE_DASHES, "");
}

/**
 * Builds a city id from its country's ISO 3166-1 alpha-2 code and its name: "co-bogota".
 * @param iso2 Lowercase alpha-2 country code.
 * @param name City name.
 * @returns The city id.
 */
function cityId(iso2: string, name: string): string {
  return `${iso2}-${slug(name)}`;
}

export { cityId };
