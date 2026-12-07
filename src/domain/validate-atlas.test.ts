import { describe, expect, it } from "vitest";

import type { Atlas } from "./atlas.ts";
import type { City } from "./city.ts";
import type { Mission } from "./mission.ts";
import type { Source } from "./source.ts";
import { TEST_ATLAS, testCity, testSource } from "./test-atlas.fixture.ts";
import { validateAtlas } from "./validate-atlas.ts";

/**
 * Validates the fixture plus one extra mission.
 * @param extra The mission to add.
 * @returns The problems reported.
 */
function withMission(extra: Mission): readonly string[] {
  return validateAtlas({ ...TEST_ATLAS, missions: [...TEST_ATLAS.missions, extra] });
}

/**
 * Validates the fixture with one city changed.
 * @param changed The city as it should now read; matched by id.
 * @returns The problems reported.
 */
function withCity(changed: City): readonly string[] {
  const others = TEST_ATLAS.cities.filter((city) => city.id !== changed.id);
  const atlas: Atlas = { ...TEST_ATLAS, cities: [...others, changed] };
  return validateAtlas(atlas);
}

describe("validateAtlas on missions", () => {
  it("accepts the fixture", () => {
    expect.hasAssertions();
    expect(validateAtlas(TEST_ATLAS)).toStrictEqual([]);
  });

  it("reports unknown cities and sources", () => {
    expect.hasAssertions();
    expect(
      withMission({ cityId: "xx-nowhere", sourceId: "JAM", status: "active", type: "embassy" }),
    ).toStrictEqual(["Mission names an unknown city: xx-nowhere"]);
    expect(
      withMission({ cityId: "co-bogota", sourceId: "XXX", status: "active", type: "embassy" }),
    ).toStrictEqual(["Mission names an unknown source: XXX"]);
  });

  it("reports one post stored both unspecified and typed", () => {
    expect.hasAssertions();
    expect(
      withMission({ cityId: "co-bogota", sourceId: "JAM", status: "active", type: "unspecified" }),
    ).toStrictEqual(["Mission stored both unspecified and typed: JAM co-bogota"]);
  });

  it("does not mistake a hidden consulate for a copy of an unspecified post", () => {
    expect.hasAssertions();
    expect(
      withMission({ cityId: "ca-toronto", sourceId: "JAM", status: "active", type: "unspecified" }),
    ).toStrictEqual([]);
  });

  it("does not mistake a closed post for a copy of an unspecified one", () => {
    expect.hasAssertions();
    // The fixture holds Belize's temporarily closed embassy in Bogotá.
    expect(
      withMission({ cityId: "co-bogota", sourceId: "BLZ", status: "active", type: "unspecified" }),
    ).toStrictEqual([]);
  });

  it("reports a mission stored twice", () => {
    expect.hasAssertions();
    expect(
      withMission({ cityId: "co-bogota", sourceId: "JAM", status: "active", type: "embassy" }),
    ).toStrictEqual(["Duplicate mission: JAM co-bogota embassy"]);
  });
});

describe("validateAtlas on joint missions", () => {
  it("refuses one joint tag in two cities", () => {
    expect.hasAssertions();
    expect(
      withMission({
        cityId: "co-bogota",
        jointMission: "oecs-rabat",
        sourceId: "OECS",
        status: "active",
        type: "embassy",
      }),
    ).toStrictEqual(["Joint mission oecs-rabat is in more than one city: ma-rabat, co-bogota"]);
  });

  it("refuses a joint mission held by a member state", () => {
    expect.hasAssertions();
    expect(
      withMission({
        cityId: "ma-rabat",
        jointMission: "oecs-rabat",
        sourceId: "JAM",
        status: "active",
        type: "embassy",
      }),
    ).toStrictEqual([
      "Joint mission oecs-rabat is held by JAM, not an organisation",
      "Joint mission oecs-rabat is held by more than one source: OECS, JAM",
    ]);
  });
});

describe("validateAtlas on reference data", () => {
  it("reports every problem at once", () => {
    expect.hasAssertions();
    const regions = [...TEST_ATLAS.regions, ...TEST_ATLAS.regions.slice(0, 1)];
    const missions = [
      ...TEST_ATLAS.missions,
      { cityId: "xx-nowhere", sourceId: "JAM", status: "active", type: "embassy" } as const,
    ];
    expect(validateAtlas({ ...TEST_ATLAS, missions, regions })).toStrictEqual([
      "Duplicate region id: latin-america",
      "Mission names an unknown city: xx-nowhere",
    ]);
  });

  it("reports duplicate city and source ids", () => {
    expect.hasAssertions();
    const cities = [...TEST_ATLAS.cities, testCity("co-bogota")];
    const sources = [...TEST_ATLAS.sources, testSource("JAM")];
    expect(validateAtlas({ ...TEST_ATLAS, cities })).toStrictEqual([
      "Duplicate city id: co-bogota",
    ]);
    expect(validateAtlas({ ...TEST_ATLAS, sources })).toStrictEqual(["Duplicate source id: JAM"]);
  });

  it("reports ids that are not plain slugs or codes", () => {
    expect.hasAssertions();
    expect(withCity({ ...testCity("ma-rabat"), id: "ma-rabat/../x" })).toContain(
      'Malformed city id: "ma-rabat/../x"',
    );
    const sources = [...TEST_ATLAS.sources, { ...testSource("JAM"), id: "jam", order: 99 }];
    expect(validateAtlas({ ...TEST_ATLAS, sources })).toStrictEqual(['Malformed source id: "jam"']);
  });

  it("reports two sources sharing a column position", () => {
    expect.hasAssertions();
    const sources = [...TEST_ATLAS.sources, { ...testSource("JAM"), id: "GUY" }];
    expect(validateAtlas({ ...TEST_ATLAS, sources })).toStrictEqual([
      "Source order 2 is used by JAM and GUY",
    ]);
  });

  it("reports an unknown region", () => {
    expect.hasAssertions();
    expect(withCity({ ...testCity("ma-rabat"), regionId: "atlantis" })).toStrictEqual([
      "City ma-rabat names an unknown region: atlantis",
    ]);
  });
});

describe("validateAtlas on cities", () => {
  it("reports coordinates off the globe", () => {
    expect.hasAssertions();
    expect(withCity({ ...testCity("ma-rabat"), lat: 200, lng: Number.NaN })).toStrictEqual([
      "City ma-rabat has coordinates off the globe: 200, NaN",
    ]);
  });

  it("reports a country split across regions", () => {
    expect.hasAssertions();
    expect(withCity({ ...testCity("us-washington-d-c"), regionId: "caribbean" })).toStrictEqual([
      "City us-washington-d-c is in caribbean, but USA is in north-america",
    ]);
  });

  it("reports a date that is not a real ISO date", () => {
    expect.hasAssertions();
    expect(validateAtlas({ ...TEST_ATLAS, updatedOn: "2026-13-45" })).toStrictEqual([
      "updatedOn is not an ISO date: 2026-13-45",
    ]);
  });
});

/**
 * Validates the fixture with one source changed.
 * @param changed The source as it should now read; matched by id.
 * @returns The problems reported.
 */
function withSource(changed: Source): readonly string[] {
  const others = TEST_ATLAS.sources.filter((source) => source.id !== changed.id);
  return validateAtlas({ ...TEST_ATLAS, sources: [...others, changed] });
}

describe("validateAtlas on capitals", () => {
  it("reports a state with no capital", () => {
    expect.hasAssertions();
    const { capital: _dropped, ...jamaica } = testSource("JAM");
    expect(withSource(jamaica)).toStrictEqual(["State JAM has no capital"]);
  });

  it("reports a capital off the globe", () => {
    expect.hasAssertions();
    const capital = { lat: 91, lng: 0, name: "Nowhere" };
    expect(withSource({ ...testSource("BLZ"), capital })).toStrictEqual([
      "State BLZ has a capital off the globe: 91, 0",
    ]);
  });

  it("reports a capital with no coordinates", () => {
    expect.hasAssertions();
    const capital = { lat: Number.NaN, lng: Number.NaN, name: "Belmopan" };
    expect(withSource({ ...testSource("BLZ"), capital })).toStrictEqual([
      "State BLZ has a capital with no coordinates",
    ]);
  });

  it("reports an organisation with a capital", () => {
    expect.hasAssertions();
    const capital = { lat: 14, lng: -61, name: "Castries" };
    expect(withSource({ ...testSource("OECS"), capital })).toStrictEqual([
      "Organisation OECS has a capital",
    ]);
  });
});
