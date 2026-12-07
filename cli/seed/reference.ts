import { asFields, asList, numeric, optionalText, scoped, text } from "./fields.ts";
import { NONE } from "./none.ts";
import { cityId } from "./slug.ts";
import type { Fields, Reference, Report, RowOf, Step } from "./types.ts";
import { ORG_ROLES, SOURCE_KINDS } from "./vocabulary.ts";

/**
 * Reads a data file that holds a list of objects.
 * @param step The loader and report.
 * @param path The file, relative to the repository root.
 * @returns Each entry with a report scoped to its position.
 */
function entries(step: Step, path: string): readonly { fields: Fields; report: Report }[] {
  const file = scoped(step.report, path);
  return asList(step.load(path), file).map((value: unknown, index: number) => {
    const report = scoped(file, `#${String(index + 1)}`);
    return { fields: asFields(value, report), report };
  });
}

/**
 * Reads data/regions.json.
 * @param step The loader and report.
 * @returns Region rows in file order.
 */
function readRegions(step: Step): readonly RowOf<"regions">[] {
  return entries(step, "data/regions.json").map(({ fields, report }, index: number) => ({
    id: text(fields, "id", report),
    name: text(fields, "name", report),
    sort_order: index + 1,
  }));
}

/**
 * Reads data/countries.json.
 * @param step The loader and report.
 * @returns The raw country objects with their reports.
 */
function countryEntries(step: Step): readonly { fields: Fields; report: Report }[] {
  const path = "data/countries.json";
  const file = scoped(step.report, path);
  const root = asFields(step.load(path), file);
  return asList(root["countries"], file).map((value: unknown, index: number) => {
    const report = scoped(file, `countries #${String(index + 1)}`);
    return { fields: asFields(value, report), report };
  });
}

/**
 * Builds a country row.
 * @param fields One entry of data/countries.json.
 * @param report Where to record problems.
 * @returns The country row.
 */
function countryRow(fields: Fields, report: Report): RowOf<"countries"> {
  const unMember = fields["un_member"];
  if (typeof unMember !== "boolean") {
    report.add("un_member must be true or false");
  }
  return {
    iso2: text(fields, "iso2", report),
    iso3: text(fields, "iso3", report),
    name: text(fields, "name", report),
    official_name: optionalText(fields, "official_name", report),
    region_id: text(fields, "region", report),
    un_member: unMember === true ? 1 : 0,
    un_region: optionalText(fields, "un_region", report),
    un_subregion: optionalText(fields, "un_subregion", report),
  };
}

const MAX_LAT = 90;
const MAX_LNG = 180;

/**
 * Reads a WGS84 coordinate pair and reports values outside their ranges.
 * @param fields The object holding lat and lng.
 * @param report Where to record problems.
 * @returns The latitude and longitude.
 */
function coordinates(fields: Fields, report: Report): { lat: number; lng: number } {
  const lat = numeric(fields, "lat", report);
  const lng = numeric(fields, "lng", report);
  if (Math.abs(lat) > MAX_LAT || Math.abs(lng) > MAX_LNG) {
    report.add(`coordinates out of range: lat ${String(lat)}, lng ${String(lng)}`);
  }
  return { lat, lng };
}

/**
 * Builds the capital city row of a country.
 * @param fields One entry of data/countries.json.
 * @param report Where to record problems.
 * @param iso2 The country's lowercase alpha-2 code.
 * @returns The city row.
 */
function capitalRow(fields: Fields, report: Report, iso2: string): RowOf<"cities"> {
  const capital = asFields(fields["capital"], scoped(report, "capital"));
  const name = text(capital, "name", report);
  const { lat, lng } = coordinates(capital, report);
  return {
    country_iso3: text(fields, "iso3", report),
    id: cityId(iso2, name),
    is_capital: 1,
    label_organization_id: NONE,
    lat,
    lng,
    name,
    notes: optionalText(capital, "note", report),
  };
}

/**
 * Builds the rows for data/extra-cities.json.
 * @param step The loader and report.
 * @param iso2ByIso3 Known countries.
 * @returns City rows that are not capitals.
 */
function extraCityRows(
  step: Step,
  iso2ByIso3: ReadonlyMap<string, string>,
): readonly RowOf<"cities">[] {
  return entries(step, "data/extra-cities.json").map(({ fields, report }) => {
    const iso3 = text(fields, "country_iso3", report);
    const name = text(fields, "name", report);
    if (!iso2ByIso3.has(iso3)) {
      report.add(`unknown country ${iso3}`);
    }
    const { lat, lng } = coordinates(fields, report);
    return {
      country_iso3: iso3,
      id: cityId(iso2ByIso3.get(iso3) ?? "", name),
      is_capital: 0,
      label_organization_id: optionalText(fields, "label_organization", report),
      lat,
      lng,
      name,
      notes: optionalText(fields, "notes", report),
    };
  });
}

/**
 * Reports any city id used twice.
 * @param cities All city rows.
 * @param report Where to record duplicates.
 */
function checkUniqueCities(cities: readonly RowOf<"cities">[], report: Report): void {
  const seen = new Set<string>();
  for (const city of cities) {
    const id = String(city["id"]);
    if (seen.has(id)) {
      report.add(`duplicate city id ${id}`);
    }
    seen.add(id);
  }
}

/**
 * Reports a city whose row label names an unknown organisation, or one with no location in that
 * city: the label must be an organisation the city actually hosts.
 * @param cities All city rows.
 * @param known Known organisations and every organisation location.
 * @param known.orgIds Known organisations.
 * @param known.locations Every organisation location.
 * @param report Where to record problems.
 */
function checkLabels(
  cities: readonly RowOf<"cities">[],
  known: {
    readonly orgIds: ReadonlySet<string>;
    readonly locations: readonly RowOf<"org_locations">[];
  },
  report: Report,
): void {
  const { locations, orgIds } = known;
  const hosted = new Set(
    locations.map((place) => `${String(place["organization_id"])} ${String(place["city_id"])}`),
  );
  for (const city of cities) {
    const label = city["label_organization_id"];
    const id = String(city["id"]);
    if (label !== NONE && !orgIds.has(String(label))) {
      report.add(`city ${id}: unknown label_organization ${String(label)}`);
    } else if (label !== NONE && !hosted.has(`${String(label)} ${id}`)) {
      report.add(`city ${id}: label_organization ${String(label)} has no location there`);
    }
  }
}

/**
 * Reads data/organizations.json into organisation and location rows.
 * @param step The loader and report.
 * @param cityIds Known cities.
 * @returns Both row lists.
 */
function readOrganizations(
  step: Step,
  cityIds: ReadonlySet<string>,
): {
  organizations: readonly RowOf<"organizations">[];
  locations: readonly RowOf<"org_locations">[];
} {
  const organizations: RowOf<"organizations">[] = [];
  const locations: RowOf<"org_locations">[] = [];
  for (const { fields, report } of entries(step, "data/organizations.json")) {
    const id = text(fields, "id", report);
    organizations.push({
      acronym: text(fields, "acronym", report),
      id,
      name: text(fields, "name", report),
      website: optionalText(fields, "website", report),
    });
    for (const pair of asList(fields["locations"], report)) {
      const [city, role] = asList(pair, report);
      if (typeof city !== "string" || !cityIds.has(city)) {
        report.add(`organisation ${id}: unknown city ${String(city)}`);
      }
      if (typeof role !== "string" || !ORG_ROLES.has(role)) {
        report.add(`organisation ${id}: bad role ${String(role)}`);
      }
      locations.push({ city_id: String(city), organization_id: id, role: String(role) });
    }
  }
  return { locations, organizations };
}

/** Countries and organisations a source may refer to. */
interface KnownSources {
  readonly iso2ByIso3: ReadonlyMap<string, string>;
  readonly orgIds: ReadonlySet<string>;
}

/**
 * Checks a source's kind and the country or organisation it refers to.
 * @param source The source's id, kind and organization_id.
 * @param source.id The source id.
 * @param source.kind The kind, "state" when the field is missing.
 * @param source.organizationId The organization_id field.
 * @param known Known countries and organisations.
 * @param report Where to record problems.
 */
function checkSource(
  source: {
    readonly id: string;
    readonly kind: string;
    readonly organizationId: string | typeof NONE;
  },
  known: KnownSources,
  report: Report,
): void {
  const { id, kind, organizationId } = source;
  if (!SOURCE_KINDS.has(kind)) {
    report.add(`source ${id}: bad kind ${kind}`);
  }
  if (kind === "state" && (!known.iso2ByIso3.has(id) || organizationId !== NONE)) {
    report.add(`source ${id}: a state must be a known country with no organization_id`);
  }
  if (kind !== "state" && (organizationId === NONE || !known.orgIds.has(organizationId))) {
    report.add(`source ${id}: an organization needs a known organization_id`);
  }
}

/**
 * Reads data/source-states.json. The file order is the display order.
 * @param step The loader and report.
 * @param known Known countries and organisations.
 * @returns Source rows.
 */
function readSources(step: Step, known: KnownSources): readonly RowOf<"source_states">[] {
  return entries(step, "data/source-states.json").map(({ fields, report }, index: number) => {
    const id = text(fields, "id", report);
    const kindField = optionalText(fields, "kind", report);
    const kind = kindField === NONE ? "state" : kindField;
    const organizationId = optionalText(fields, "organization_id", report);
    checkSource({ id, kind, organizationId }, known, report);
    return {
      country_iso3: kind === "state" ? id : NONE,
      id,
      kind,
      name: text(fields, "name", report),
      organization_id: organizationId,
      short_name: text(fields, "short_name", report),
      sort_order: index + 1,
    };
  });
}

/**
 * Reads and checks every reference data file.
 * @param step The loader and report.
 * @returns The rows plus lookups for the later steps.
 */
function readReference(step: Step): Reference {
  const countryList = countryEntries(step);
  const countries = countryList.map(({ fields, report }) => countryRow(fields, report));
  const iso2ByIso3 = new Map(
    countries.map((row) => [String(row["iso3"]), String(row["iso2"]).toLowerCase()]),
  );
  const capitals = countryList.map(({ fields, report }) =>
    capitalRow(fields, report, iso2ByIso3.get(text(fields, "iso3", report)) ?? ""),
  );
  const cities = [...capitals, ...extraCityRows(step, iso2ByIso3)];
  checkUniqueCities(cities, step.report);
  const cityIds = new Set(cities.map((row) => String(row["id"])));
  const { organizations, locations } = readOrganizations(step, cityIds);
  const orgIds = new Set(organizations.map((row) => String(row["id"])));
  checkLabels(cities, { locations, orgIds }, step.report);
  return {
    cities,
    countries,
    countryOfCity: new Map(cities.map((row) => [String(row["id"]), String(row["country_iso3"])])),
    iso2ByIso3,
    orgLocations: locations,
    organizations,
    regions: readRegions(step),
    sources: readSources(step, {
      iso2ByIso3,
      orgIds,
    }),
  };
}

export { readReference };
