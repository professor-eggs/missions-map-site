/*
 * The public copy of the data (Xavier, 2026-12-06): the research files stay in the private
 * repository professor-eggs/missions-map-data, and this repository gets a copy that keeps only
 * what the site shows and the public sources behind it. Every file is named here with the fields
 * it may publish, so a file or field added later stays private until it is added here on
 * purpose; an unknown file stops the export.
 *
 * Left out of the public copy:
 * - every free-text note (on missions, claims, evidence, cities and capitals): notes quote
 *   Google listings and record the research and its review;
 * - evidence that links to private material (see private-link.ts).
 */
import { hostOf } from "./link-host.ts";
import { publicMapsLink } from "./maps-link.ts";
import { isPrivateLink } from "./private-link.ts";

/** A parsed JSON object. */
type JsonObject = Readonly<Record<string, unknown>>;

const MISSION_FIELDS = [
  "city_id",
  "mission_type",
  "status",
  "confidence",
  "joint_mission",
  "google_place_id",
  "verified_at",
] as const;

const CLAIM_FIELDS = [
  "source_id",
  "country_iso3",
  "city_name",
  "claimed_type",
  "origin",
  "reason",
  "google_place_id",
] as const;

const EVIDENCE_FIELDS = ["url", "kind", "checked_at"] as const;

const COUNTRY_FIELDS = [
  "iso3",
  "iso2",
  "name",
  "official_name",
  "region",
  "un_region",
  "un_subregion",
  "un_member",
] as const;
const CAPITAL_FIELDS = ["name", "lat", "lng"] as const;

const SOURCE_STATES_FILE = "source-states.json";

/** The plain reference lists, with the fields each entry may publish. */
const REFERENCE_LISTS: ReadonlyMap<string, readonly string[]> = new Map([
  ["extra-cities.json", ["country_iso3", "name", "lat", "lng", "label_organization"]],
  ["regions.json", ["id", "name"]],
  [SOURCE_STATES_FILE, ["id", "name", "short_name", "kind", "organization_id"]],
]);

/**
 * Narrows a parsed JSON value to an object.
 * @param value The value.
 * @param where What it is, for the error.
 * @returns The object.
 */
function asObject(value: unknown, where: string): JsonObject {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return Object.fromEntries(Object.entries(value));
  }
  throw new TypeError(`${where} is not an object`);
}

/**
 * Narrows a parsed JSON value to a list.
 * @param value The value.
 * @param where What it is, for the error.
 * @returns The list.
 */
function asArray(value: unknown, where: string): readonly unknown[] {
  if (Array.isArray(value)) {
    return value.map((item: unknown) => item);
  }
  throw new TypeError(`${where} is not a list`);
}

/**
 * Copies the allowed fields of an object, in the allow-list's order.
 * @param source The object.
 * @param fields The fields to keep.
 * @returns The copy.
 */
function pick(source: JsonObject, fields: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(
    fields.filter((field) => Object.hasOwn(source, field)).map((field) => [field, source[field]]),
  );
}

/**
 * A record's Google place id.
 * @param record A mission or a claim.
 * @returns Its place id, or "" when it has none.
 */
function placeIdOf(record: JsonObject): string {
  const placeId = record["google_place_id"];
  return typeof placeId === "string" ? placeId : "";
}

/**
 * The public part of an evidence list: public links only, without notes.
 * @param value The evidence list.
 * @param where What it belongs to, for errors.
 * @param placeId The record's own Google place id, or "" when it has none: a Maps link to any
 *   other place is left out, since only its note said why it was there.
 * @returns The public evidence.
 */
function publicEvidence(value: unknown, where: string, placeId: string): Record<string, unknown>[] {
  return asArray(value ?? [], `${where} evidence`)
    .map((entry) => asObject(entry, `${where} evidence entry`))
    .filter((entry) => !isPrivateLink(entry["url"]))
    .map((entry) =>
      Object.assign(pick(entry, EVIDENCE_FIELDS), {
        url: publicMapsLink(String(entry["url"]), placeId),
      }),
    )
    .filter((entry) => entry.url !== "");
}

/**
 * How a left-out link is shown in an error: by its host only, which is enough to find the entry
 * in the data file and never copies a private document's address into an error that may be
 * pasted somewhere public.
 * @param url The link.
 * @returns Its host, or a note when there is none.
 */
function shownLink(url: unknown): string {
  if (typeof url !== "string" || !URL.canParse(url)) {
    return "(entry without a valid url)";
  }
  return `a link on ${hostOf(url)}`;
}

/**
 * Names a mission that has no public source, with where its left-out links point, so a public
 * page the link check refused by mistake can be found and fixed.
 * @param mission The mission from the data repository.
 * @returns Its city and its links.
 */
function unsourcedMission(mission: JsonObject): string {
  const city = String(mission["city_id"]);
  const links = asArray(mission["evidence"] ?? [], `${city} evidence`).map((entry) =>
    shownLink(asObject(entry, `${city} evidence entry`)["url"]),
  );
  return links.length === 0 ? `${city} (no evidence)` : `${city} (left out: ${links.join(", ")})`;
}

/**
 * The public copy of one source's missions file (data/missions/<SOURCE>.json).
 * @param value The parsed file.
 * @param file Its path, for errors.
 * @returns The public copy.
 */
function publicMissionFile(value: unknown, file: string): Record<string, unknown> {
  const parsed = asObject(value, file);
  const pairs = asArray(parsed["missions"], `${file} missions`).map((entry) => {
    const mission = asObject(entry, `${file} mission`);
    const where = `${file} ${String(mission["city_id"])}`;
    const evidence = publicEvidence(mission["evidence"], where, placeIdOf(mission));
    return { copy: Object.assign(pick(mission, MISSION_FIELDS), { evidence }), mission };
  });
  const unsourced = pairs
    .filter(({ copy }) => copy.evidence.length === 0)
    .map(({ mission }) => unsourcedMission(mission));
  if (unsourced.length > 0) {
    throw new Error(
      `${file}: no public source for ${unsourced.join("; ")}; add one before they can be published`,
    );
  }
  return { missions: pairs.map(({ copy }) => copy), source_id: parsed["source_id"] };
}

/**
 * The latest check date of a claim: its own date if it has one, and every evidence entry's,
 * private sources included. The date is not private, and without it the public copy would date
 * the claim by its public sources only.
 * @param claim The claim from the data repository.
 * @param where What it is, for errors.
 * @returns The date (YYYY-MM-DD), or "" when there is none.
 */
function latestCheck(claim: JsonObject, where: string): string {
  const evidenceDates = asArray(claim["evidence"] ?? [], `${where} evidence`).map(
    (entry) => asObject(entry, `${where} evidence entry`)["checked_at"],
  );
  const dates = [claim["checked_at"], ...evidenceDates].filter((date) => typeof date === "string");
  return dates.toSorted().at(-1) ?? "";
}

/**
 * The public copy of the rejected claims (data/rejected-claims.json). A claim keeps at least
 * one public source, or it is left out: the seed needs evidence for every claim.
 * @param value The parsed file.
 * @param file Its path, for errors.
 * @returns The public copy.
 */
function publicClaimsFile(value: unknown, file: string): Record<string, unknown>[] {
  return asArray(value, file)
    .map((entry) => {
      const claim = asObject(entry, `${file} claim`);
      const where = `${file} ${String(claim["source_id"])} ${String(claim["city_name"])}`;
      return Object.assign(pick(claim, CLAIM_FIELDS), {
        checked_at: latestCheck(claim, where),
        evidence: publicEvidence(claim["evidence"], where, placeIdOf(claim)),
      });
    })
    .filter((claim) => claim.evidence.length > 0);
}

/**
 * The public copy of the countries file (data/countries.json): its source line and, for each
 * country, the listed fields and its capital's name and coordinates.
 * @param value The parsed file.
 * @param file Its path, for errors.
 * @returns The public copy.
 */
function publicCountriesFile(value: unknown, file: string): Record<string, unknown> {
  const parsed = asObject(value, file);
  const countries = asArray(parsed["countries"], `${file} countries`).map((entry) => {
    const country = asObject(entry, `${file} country`);
    const capital = asObject(country["capital"], `${file} ${String(country["iso3"])} capital`);
    return Object.assign(pick(country, COUNTRY_FIELDS), {
      capital: pick(capital, CAPITAL_FIELDS),
    });
  });
  return { _source: parsed["_source"], countries };
}

/** An organisation location is [city id, role]. */
const LOCATION_PARTS = 2;

/**
 * One organisation location, checked to be exactly a city id and a role.
 * @param value The location.
 * @param where What it belongs to, for errors.
 * @returns The location.
 */
function publicLocation(value: unknown, where: string): readonly [string, string] {
  const location = asArray(value, `${where} location`);
  const [city, role] = location;
  if (location.length !== LOCATION_PARTS || typeof city !== "string" || typeof role !== "string") {
    throw new TypeError(`${where} location is not [city id, role]`);
  }
  return [city, role];
}

/**
 * The public copy of the organisations (data/organizations.json): the listed fields, each
 * location as [city id, role], and the website only when it is a public link.
 * @param value The parsed file.
 * @param file Its path, for errors.
 * @returns The public copy.
 */
function publicOrganizationsFile(value: unknown, file: string): unknown[] {
  return asArray(value, file).map((entry) => {
    const organization = asObject(entry, `${file} entry`);
    const where = `${file} ${String(organization["id"])}`;
    const website = organization["website"] ?? "";
    if (website !== "" && isPrivateLink(website)) {
      throw new Error(`${where} website is not a public link`);
    }
    const locations = asArray(organization["locations"], `${where} locations`).map((location) =>
      publicLocation(location, where),
    );
    return Object.assign(pick(organization, ["id", "acronym", "name", "website"]), { locations });
  });
}

/**
 * The public copy of a plain reference list.
 * @param value The parsed file.
 * @param file Its path, for errors.
 * @param fields The fields each entry may publish.
 * @returns The public copy.
 */
function publicList(value: unknown, file: string, fields: readonly string[]): unknown[] {
  return asArray(value, file).map((entry) => pick(asObject(entry, `${file} entry`), fields));
}

const CLAIMS_FILE = "rejected-claims.json";
const COUNTRIES_FILE = "countries.json";
const ORGANIZATIONS_FILE = "organizations.json";
const MISSIONS_FILE = /^missions\/[A-Z]+\.json$/u;

/** One kind of public file: which names it covers and how its public copy is made. */
interface Redactor {
  readonly matches: (name: string) => boolean;
  readonly redact: (value: unknown, file: string) => unknown;
}

/** Every public file. A file no entry matches stays private. */
const REDACTORS: readonly Redactor[] = [
  {
    matches: (name) => REFERENCE_LISTS.has(name),
    redact: (value, file) => publicList(value, file, REFERENCE_LISTS.get(file) ?? []),
  },
  { matches: (name) => name === ORGANIZATIONS_FILE, redact: publicOrganizationsFile },
  { matches: (name) => name === COUNTRIES_FILE, redact: publicCountriesFile },
  { matches: (name) => name === CLAIMS_FILE, redact: publicClaimsFile },
  { matches: (name) => MISSIONS_FILE.test(name), redact: publicMissionFile },
];

/**
 * The public copy of one data file. Throws on a file this module does not know, so a new file
 * stays private until someone decides what it may publish.
 * @param name The file's path under data/, with forward slashes.
 * @param value Its parsed contents.
 * @returns The public copy.
 */
function publicCopy(name: string, value: unknown): unknown {
  const redactor = REDACTORS.find(({ matches }) => matches(name));
  if (!redactor) {
    throw new Error(
      `data/${name} is not a known public file; add it to cli/public-data/redact.ts on purpose`,
    );
  }
  return redactor.redact(value, name);
}

/**
 * Whether a file under data/ is one the export publishes, so a JSON file it does not know is
 * never deleted by it.
 * @param name The file's path under data/, with forward slashes.
 * @returns True for a published file.
 */
function isPublicFileName(name: string): boolean {
  return REDACTORS.some(({ matches }) => matches(name));
}

/**
 * The public files every data checkout has: the fixed files, and one missions file for each
 * source state. A checkout missing one is partial or old, and exporting it would delete the
 * file's public copy.
 * @param sourceStates The parsed source-states.json.
 * @returns The files, by their path under data/.
 */
function expectedPublicFiles(sourceStates: unknown): string[] {
  const missions = asArray(sourceStates, SOURCE_STATES_FILE).map(
    (entry) => `missions/${String(asObject(entry, `${SOURCE_STATES_FILE} entry`)["id"])}.json`,
  );
  return [...REFERENCE_LISTS.keys(), ORGANIZATIONS_FILE, COUNTRIES_FILE, CLAIMS_FILE, ...missions];
}

export { SOURCE_STATES_FILE, expectedPublicFiles, isPublicFileName, publicCopy };
