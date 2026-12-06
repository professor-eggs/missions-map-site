import { describe, expect, it } from "vitest";

import { buildMatrix } from "./build-matrix.ts";
import type { City } from "./city.ts";
import { rankCities } from "./rank-cities.ts";
import { PUBLIC_ATLAS, TEST_ATLAS, publishForTest } from "./test-atlas.fixture.ts";

const MATRIX = buildMatrix(PUBLIC_ATLAS);
const ALL = 20;
const TWO = 2;

/**
 * Ranks the fixture's cities.
 * @param query What the person typed.
 * @param limit How many suggestions at most.
 * @returns The suggested city ids, best first.
 */
function ranked(query: string, limit = ALL): readonly string[] {
  return rankCities(MATRIX, query, limit).cities.map((suggestion) => suggestion.city.id);
}

/**
 * Ranks the fixture's cities after renaming some. New York has the most diplomatic missions,
 * so renaming it tests that a better match beats a busier city.
 * @param names New names and countries by city id.
 * @param query What the person typed.
 * @returns The suggested city ids, best first.
 */
function rankedRenamed(
  names: Readonly<Record<string, readonly [string, string]>>,
  query: string,
): readonly string[] {
  const cities = TEST_ATLAS.cities.map((city): City => {
    const renamed = names[city.id];
    if (!renamed) {
      return city;
    }
    const { label: _, ...unlabelled } = city;
    return { ...unlabelled, countryName: renamed[1], name: renamed[0] };
  });
  const matrix = buildMatrix(publishForTest({ ...TEST_ATLAS, cities }));
  return rankCities(matrix, query, ALL).cities.map((suggestion) => suggestion.city.id);
}

describe("rankCities", () => {
  it("suggests the cities with the most diplomatic missions for a blank query, ties in table order", () => {
    expect.hasAssertions();
    const suggestions = rankCities(MATRIX, "  ", TWO);
    expect(suggestions.near).toBe(false);
    expect(suggestions.cities.map((suggestion) => suggestion.city.id)).toStrictEqual([
      "us-new-york",
      "us-washington-d-c",
    ]);
    expect(suggestions.cities.map((suggestion) => suggestion.sourceCount)).toStrictEqual([TWO, 1]);
  });

  it("puts a match on the city's name before a match on its country or label", () => {
    expect.hasAssertions();
    /* "new" starts New York's name. "states" matches only the country of New York and
       Washington, so New York, with more diplomatic missions, comes first. */
    expect(ranked("new")[0]).toBe("us-new-york");
    expect(ranked("states")).toStrictEqual(["us-new-york", "us-washington-d-c"]);
  });

  it("puts any name match before the city typed with its country, and that before a country", () => {
    expect.hasAssertions();
    const york = { "co-bogota": ["Late Yorkton", "Yorkshire"] } as const;
    expect(rankedRenamed(york, "york")).toStrictEqual(["us-new-york", "co-bogota"]);
    const states = { "co-bogota": ["Statesville", "Colombia"] } as const;
    expect(rankedRenamed(states, "united states")).toStrictEqual([
      "us-new-york",
      "us-washington-d-c",
    ]);
  });
});

describe("rankCities scoring", () => {
  it("counts a typed name as whole only when every word is whole, and scores its best word", () => {
    expect.hasAssertions();
    const york = { "co-bogota": ["Ne York", "Colombia"] } as const;
    expect(rankedRenamed(york, "ne york")).toStrictEqual(["co-bogota", "us-new-york"]);
    const san = {
      "co-bogota": ["Port Sanaa San", "Colombia"],
      "us-new-york": ["Old Sanaa", "Yemen"],
    } as const;
    expect(rankedRenamed(san, "san")).toStrictEqual([
      "sv-san-salvador",
      "co-bogota",
      "us-new-york",
    ]);
  });

  it("puts a whole country name before one it only starts or ends", () => {
    expect.hasAssertions();
    const dominica = {
      "co-bogota": ["Roseau", "Dominica"],
      "us-new-york": ["Santo Domingo", "Dominican Republic"],
    } as const;
    expect(rankedRenamed(dominica, "dominica")).toStrictEqual(["co-bogota", "us-new-york"]);
    const guinea = {
      "ma-rabat": ["Conakry", "Guinea"],
      "us-new-york": ["Port Moresby", "Papua New Guinea"],
    } as const;
    expect(rankedRenamed(guinea, "guinea")).toStrictEqual(["ma-rabat", "us-new-york"]);
  });
});

describe("rankCities matching", () => {
  it("finds a city typed with its country", () => {
    expect.hasAssertions();
    expect(ranked("bogota colombia")).toStrictEqual(["co-bogota"]);
    expect(ranked("york united")).toStrictEqual(["us-new-york"]);
  });

  it("offers near spellings of a city name only when nothing matches, and says so", () => {
    expect.hasAssertions();
    expect(rankCities(MATRIX, "bogata", ALL).near).toBe(true);
    expect(ranked("bogata")).toStrictEqual(["co-bogota"]);
    expect(rankCities(MATRIX, "bogota", ALL).near).toBe(false);
    expect(ranked("rbaat")).toStrictEqual(["ma-rabat"]);
    expect(ranked("bga")).toStrictEqual([]);
  });

  it("offers a short query only names one typo from a whole word", () => {
    expect.hasAssertions();
    expect(rankedRenamed({ "co-bogota": ["Beirut", "Lebanon"] }, "bern")).toStrictEqual([]);
    expect(rankedRenamed({ "co-bogota": ["Bern", "Switzerland"] }, "bren")).toStrictEqual([
      "co-bogota",
    ]);
  });

  it("offers no near spelling when a city matches", () => {
    expect.hasAssertions();
    expect(rankedRenamed({ "co-bogota": ["Rabta", "Colombia"] }, "rabat")).toStrictEqual([
      "ma-rabat",
    ]);
  });

  it("never guesses at a country or label", () => {
    expect.hasAssertions();
    expect(ranked("moroco")).toStrictEqual([]);
    expect(ranked("colombai")).toStrictEqual([]);
    expect(rankedRenamed({ "co-bogota": ["Dublin", "Ireland"] }, "iceland")).toStrictEqual([]);
  });

  it("never suggests a city the matrix does not show", () => {
    expect.hasAssertions();
    expect(ranked("toronto")).toStrictEqual([]);
  });

  it("stops at the limit, and counts every city found", () => {
    expect.hasAssertions();
    expect(ranked("", 1)).toHaveLength(1);
    expect(rankCities(MATRIX, "states", 1).total).toBe(TWO);
  });
});
