import type { Atlas } from "./atlas.ts";
import type { City } from "./city.ts";
import type { DisplayedAtlas } from "./displayed-atlas.ts";
import { publishAtlas } from "./publish-atlas.ts";
import type { Source } from "./source.ts";

/**
 * A small data set for tests, shaped like the real one: two countries and the OECS, with
 * cities listed out of alphabetical order (San Salvador before Bogotá) so sorting is tested. Hidden missions are mixed in: Jamaica's consulate in New York (with its own
 * place id), Toronto (consulate only), Brasília (consulate and embassy), Belize's temporarily
 * closed embassy in Bogotá. Washington, D.C. and Saint John's test punctuation in search.
 */
const TEST_ATLAS: Atlas = {
  cities: [
    {
      countryIso3: "COL",
      countryName: "Colombia",
      id: "co-bogota",
      lat: 4.711,
      lng: -74.0721,
      name: "Bogotá",
      regionId: "latin-america",
    },
    {
      countryIso3: "SLV",
      countryName: "El Salvador",
      id: "sv-san-salvador",
      lat: 13.6929,
      lng: -89.2182,
      name: "San Salvador",
      regionId: "latin-america",
    },
    {
      countryIso3: "USA",
      countryName: "United States",
      id: "us-new-york",
      label: "United Nations",
      lat: 40.7128,
      lng: -74.006,
      name: "New York",
      regionId: "north-america",
    },
    {
      countryIso3: "MAR",
      countryName: "Morocco",
      id: "ma-rabat",
      lat: 34.0209,
      lng: -6.8416,
      name: "Rabat",
      regionId: "africa",
    },
    {
      countryIso3: "USA",
      countryName: "United States",
      id: "us-washington-d-c",
      lat: 38.9072,
      lng: -77.0369,
      name: "Washington, D.C.",
      regionId: "north-america",
    },
    {
      countryIso3: "ATG",
      countryName: "Antigua and Barbuda",
      id: "ag-saint-johns",
      lat: 17.1274,
      lng: -61.8468,
      name: "Saint John's",
      regionId: "caribbean",
    },
    {
      countryIso3: "CAN",
      countryName: "Canada",
      id: "ca-toronto",
      lat: 43.6532,
      lng: -79.3832,
      name: "Toronto",
      regionId: "north-america",
    },
    {
      countryIso3: "BRA",
      countryName: "Brazil",
      id: "br-brasilia",
      lat: -15.7939,
      lng: -47.8828,
      name: "Brasília",
      regionId: "latin-america",
    },
  ],
  missions: [
    {
      cityId: "us-new-york",
      googlePlaceId: "place-jam-un",
      sourceId: "JAM",
      status: "active",
      type: "permanent_mission",
    },
    {
      cityId: "us-new-york",
      googlePlaceId: "place-jam-consulate",
      sourceId: "JAM",
      status: "active",
      type: "consulate_general",
    },
    { cityId: "us-new-york", sourceId: "BLZ", status: "active", type: "permanent_mission" },
    {
      cityId: "co-bogota",
      googlePlaceId: "place-jam-bogota",
      sourceId: "JAM",
      status: "active",
      type: "embassy",
    },
    { cityId: "co-bogota", sourceId: "BLZ", status: "temporarily_closed", type: "embassy" },
    { cityId: "sv-san-salvador", sourceId: "BLZ", status: "active", type: "embassy" },
    {
      cityId: "ma-rabat",
      jointMission: "oecs-rabat",
      sourceId: "OECS",
      status: "active",
      type: "embassy",
    },
    { cityId: "us-washington-d-c", sourceId: "BLZ", status: "active", type: "embassy" },
    { cityId: "ag-saint-johns", sourceId: "JAM", status: "active", type: "high_commission" },
    { cityId: "ca-toronto", sourceId: "JAM", status: "active", type: "consulate_general" },
    { cityId: "br-brasilia", sourceId: "BLZ", status: "active", type: "consulate" },
    { cityId: "br-brasilia", sourceId: "BLZ", status: "active", type: "embassy" },
  ],
  regions: [
    { id: "latin-america", name: "Latin America", order: 2 },
    { id: "north-america", name: "North America", order: 1 },
    { id: "africa", name: "Africa", order: 3 },
    { id: "europe", name: "Europe", order: 4 },
    { id: "caribbean", name: "Caribbean", order: 5 },
  ],
  sources: [
    {
      id: "OECS",
      kind: "organization",
      name: "Organisation of Eastern Caribbean States",
      order: 3,
      shortName: "OECS",
    },
    {
      capital: { lat: 17.9771, lng: -76.7674, name: "Kingston" },
      id: "JAM",
      kind: "state",
      name: "Jamaica",
      order: 2,
      shortName: "Jamaica",
    },
    {
      capital: { lat: 17.252, lng: -88.7671, name: "Belmopan" },
      id: "BLZ",
      kind: "state",
      name: "Belize",
      order: 1,
      shortName: "Belize",
    },
  ],
  updatedOn: "2026-12-01",
};

/**
 * Looks up a test city, failing loudly if the fixture no longer has it.
 * @param id The city id.
 * @returns The city.
 */
function testCity(id: string): City {
  const city = TEST_ATLAS.cities.find((candidate) => candidate.id === id);
  if (!city) {
    throw new Error(`No test city ${id}`);
  }
  return city;
}

/**
 * Looks up a test source, failing loudly if the fixture no longer has it.
 * @param id The source id.
 * @returns The source.
 */
function testSource(id: string): Source {
  const source = TEST_ATLAS.sources.find((candidate) => candidate.id === id);
  if (!source) {
    throw new Error(`No test source ${id}`);
  }
  return source;
}

/**
 * Publishes a test data set, failing loudly if it does not validate.
 * @param atlas The full data set.
 * @returns The public data set.
 */
function publishForTest(atlas: Atlas): DisplayedAtlas {
  const published = publishAtlas(atlas);
  if (!published.ok) {
    throw new Error(published.problems.join("; "));
  }
  return published.atlas;
}

/** The fixture as the views see it: hidden missions removed. */
const PUBLIC_ATLAS = publishForTest(TEST_ATLAS);

export { PUBLIC_ATLAS, TEST_ATLAS, publishForTest, testCity, testSource };
