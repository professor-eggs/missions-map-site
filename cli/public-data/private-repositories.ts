/**
 * The private repositories, as owner/name in lower case. Links into them never enter this
 * repository; the export and both leak tests read this one list.
 */
const PRIVATE_REPOSITORIES: readonly string[] = [
  "professor-eggs/missions-map",
  "professor-eggs/missions-map-data",
];

/**
 * A regular expression source matching any private repository's owner/name, and not a longer
 * name that starts with one (missions-map-site is public).
 */
const PRIVATE_REPOSITORY_PATTERN = `(?:${PRIVATE_REPOSITORIES.map((name) =>
  name.replaceAll(/[.*+?^${}()|[\]\\/]/gu, String.raw`\$&`),
).join("|")})(?![\\w-])`;

export { PRIVATE_REPOSITORIES, PRIVATE_REPOSITORY_PATTERN };
