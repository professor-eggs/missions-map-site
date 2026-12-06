/** The forms ids take: city slugs `<iso2>-<name>`, upper-case source codes, lower-case region slugs. */
const ID_FORMATS = {
  city: /^[a-z]{2}(?:-[a-z0-9]+)+$/u,
  region: /^[a-z]+(?:-[a-z]+)*$/u,
  source: /^[A-Z]{3,}$/u,
} as const;

export { ID_FORMATS };
