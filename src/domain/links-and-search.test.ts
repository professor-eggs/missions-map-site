import { describe, expect, it } from "vitest";

import { buildMatrix } from "./build-matrix.ts";
import type { DisplayedMission } from "./displayed-atlas.ts";
import { cityMapsUrl, isPinned, missionMapsUrl } from "./google-maps-url.ts";
import { searchCities } from "./search-cities.ts";
import {
  PUBLIC_ATLAS,
  TEST_ATLAS,
  publishForTest,
  testCity,
  testSource,
} from "./test-atlas.fixture.ts";

/**
 * Runs a city search on the fixture.
 * @param query What the person typed.
 * @returns Matching city ids.
 */
function found(query: string): readonly string[] {
  return searchCities(buildMatrix(PUBLIC_ATLAS), query).map((city) => city.id);
}

/**
 * Runs a city search on the fixture with Bogotá renamed, to test letters the fixture lacks.
 * @param name The name to give Bogotá.
 * @param query What the person typed.
 * @returns Matching city ids.
 */
function foundRenamed(name: string, query: string): readonly string[] {
  const cities = TEST_ATLAS.cities.map((city) => ({
    ...city,
    name: city.id === "co-bogota" ? name : city.name,
  }));
  const matrix = buildMatrix(publishForTest({ ...TEST_ATLAS, cities }));
  return searchCities(matrix, query).map((city) => city.id);
}

/** A displayed mission with a place id. */
const BOGOTA_EMBASSY: DisplayedMission = {
  cityId: "co-bogota",
  googlePlaceId: "place-jam-bogota",
  sourceId: "JAM",
  status: "active",
  type: "embassy",
};

/** A displayed mission without a place id. */
const BLZ_UN: DisplayedMission = {
  cityId: "us-new-york",
  sourceId: "BLZ",
  status: "active",
  type: "embassy",
};

/**
 * A mission's Maps link, failing the test when it has no place id.
 * @param mission The mission.
 * @param sourceId Whose mission it is.
 * @param cityId Where it is.
 * @returns The parsed URL.
 */
function pinnedUrl(mission: DisplayedMission, sourceId: string, cityId: string): URL {
  if (!isPinned(mission)) {
    throw new TypeError("expected a pinned mission");
  }
  return new URL(missionMapsUrl(testSource(sourceId), testCity(cityId), mission));
}

describe("google Maps links", () => {
  it("pins a mission by place id", () => {
    expect.hasAssertions();
    const url = pinnedUrl(BOGOTA_EMBASSY, "JAM", "co-bogota");
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/search/");
    expect(url.searchParams.get("query_place_id")).toBe("place-jam-bogota");
    expect(url.searchParams.get("query")).toBe("Embassy of Jamaica, Bogotá, Colombia");
  });

  it("pins only a mission with a place id, so Google never guesses", () => {
    expect.hasAssertions();
    const { googlePlaceId: _, ...unpinned } = BOGOTA_EMBASSY;
    expect(isPinned(BOGOTA_EMBASSY)).toBe(true);
    expect(isPinned(unpinned)).toBe(false);
  });

  it("does not pin an empty or blank place id", () => {
    expect.hasAssertions();
    expect(
      ["", "  "].map((googlePlaceId) => isPinned({ ...BOGOTA_EMBASSY, googlePlaceId })),
    ).toStrictEqual([false, false]);
  });

  it("names the mission by its type", () => {
    expect.hasAssertions();
    const mission: DisplayedMission = {
      ...BLZ_UN,
      googlePlaceId: "place-blz-un",
      type: "permanent_mission",
    };
    expect(pinnedUrl(mission, "BLZ", "us-new-york").searchParams.get("query")).toBe(
      "Permanent Mission of Belize, New York, United States",
    );
  });

  it("searches a city by its real country, not its row label", () => {
    expect.hasAssertions();
    const url = new URL(cityMapsUrl(testCity("us-new-york")));
    expect(url.searchParams.get("query")).toBe("New York, United States");
  });
});

describe("searchCities", () => {
  it("ignores accents and case", () => {
    expect.hasAssertions();
    expect(found("BOGOTA")).toStrictEqual(["co-bogota"]);
    expect(found("brasilia")).toStrictEqual(["br-brasilia"]);
  });

  it("matches the start of any word, the country and the label", () => {
    expect.hasAssertions();
    expect(found("salv")).toStrictEqual(["sv-san-salvador"]);
    expect(found("united states")).toStrictEqual(["us-new-york", "us-washington-d-c"]);
    expect(found("united nations")).toStrictEqual(["us-new-york"]);
    expect(found("morocco")).toStrictEqual(["ma-rabat"]);
  });

  it("matches word sequences", () => {
    expect.hasAssertions();
    expect(found("san sal")).toStrictEqual(["sv-san-salvador"]);
  });

  it("finds names with full stops or apostrophes however they are typed", () => {
    expect.hasAssertions();
    expect(found("washington dc")).toStrictEqual(["us-washington-d-c"]);
    expect(found("d.c.")).toStrictEqual(["us-washington-d-c"]);
    expect(found("D.C.")).toStrictEqual(["us-washington-d-c"]);
    expect(found("saint johns")).toStrictEqual(["ag-saint-johns"]);
    expect(found("saint john\u2019s")).toStrictEqual(["ag-saint-johns"]);
  });

  it("finds a city typed with its country or label", () => {
    expect.hasAssertions();
    expect(found("Bogotá, Colombia")).toStrictEqual(["co-bogota"]);
    expect(found("rabat morocco")).toStrictEqual(["ma-rabat"]);
    expect(found("new york united states")).toStrictEqual(["us-new-york"]);
    expect(found("new york united nations")).toStrictEqual(["us-new-york"]);
  });

  it("folds letters that do not decompose, and modifier apostrophes", () => {
    expect.hasAssertions();
    expect(foundRenamed("Łódź", "lodz")).toStrictEqual(["co-bogota"]);
    expect(foundRenamed("Straße", "strasse")).toStrictEqual(["co-bogota"]);
    expect(foundRenamed("Nuku\u02BBalofa", "alofa")).toStrictEqual(["co-bogota"]);
    expect(foundRenamed("Nuku\u02BBalofa", "nuku'alofa")).toStrictEqual(["co-bogota"]);
  });

  it("never finds a city the matrix does not show", () => {
    expect.hasAssertions();
    expect(found("toronto")).toStrictEqual([]);
  });

  it("finds nothing for a blank query or a mid-word fragment", () => {
    expect.hasAssertions();
    expect(found("   ")).toStrictEqual([]);
    expect(found("ogot")).toStrictEqual([]);
  });
});
