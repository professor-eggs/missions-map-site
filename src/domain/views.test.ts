import { describe, expect, it } from "vitest";

import { buildMatrix } from "./build-matrix.ts";
import { citiesOfSource } from "./cities-of-source.ts";
import { missionsInCity } from "./missions-in-city.ts";
import { placeLabel } from "./place-label.ts";
import { PUBLIC_ATLAS, testCity } from "./test-atlas.fixture.ts";

/**
 * City ids of one source's country view.
 * @param sourceId The source.
 * @returns City ids in display order.
 */
function cityIdsOf(sourceId: string): readonly string[] {
  return citiesOfSource(buildMatrix(PUBLIC_ATLAS), sourceId).map((city) => city.id);
}

describe("citiesOfSource", () => {
  it("lists a source's cities by region, then A to Z, without consulates", () => {
    expect.hasAssertions();
    expect(cityIdsOf("BLZ")).toStrictEqual([
      "us-new-york",
      "us-washington-d-c",
      "br-brasilia",
      "sv-san-salvador",
    ]);
    expect(cityIdsOf("OECS")).toStrictEqual(["ma-rabat"]);
    expect(cityIdsOf("JAM")).toStrictEqual(["us-new-york", "co-bogota", "ag-saint-johns"]);
  });

  it("returns nothing for an unknown source", () => {
    expect.hasAssertions();
    expect(cityIdsOf("XXX")).toStrictEqual([]);
  });
});

describe("missionsInCity", () => {
  it("lists sources in column order", () => {
    expect.hasAssertions();
    const ids = missionsInCity(PUBLIC_ATLAS, "us-new-york").map((entry) => entry.source.id);
    expect(ids).toStrictEqual(["BLZ", "JAM"]);
  });

  it("keeps only displayed missions, so a consulate's place id never reaches the card", () => {
    expect.hasAssertions();
    const jamaica = missionsInCity(PUBLIC_ATLAS, "us-new-york").find(
      (entry) => entry.source.id === "JAM",
    );
    expect(jamaica?.missions.map((mission) => mission.googlePlaceId)).toStrictEqual([
      "place-jam-un",
    ]);
    const brasilia = missionsInCity(PUBLIC_ATLAS, "br-brasilia").flatMap((entry) => entry.missions);
    expect(brasilia.map((mission) => mission.type)).toStrictEqual(["embassy"]);
  });

  it("hides consulate-only and closed posts", () => {
    expect.hasAssertions();
    expect(missionsInCity(PUBLIC_ATLAS, "ca-toronto")).toStrictEqual([]);
    expect(missionsInCity(PUBLIC_ATLAS, "co-bogota").map((entry) => entry.source.id)).toStrictEqual(
      ["JAM"],
    );
    expect(missionsInCity(PUBLIC_ATLAS, "ma-rabat").map((entry) => entry.source.id)).toStrictEqual([
      "OECS",
    ]);
  });
});

describe("placeLabel", () => {
  it("prefers the row label over the country", () => {
    expect.hasAssertions();
    expect(placeLabel(testCity("us-new-york"))).toBe("United Nations");
    expect(placeLabel(testCity("sv-san-salvador"))).toBe("El Salvador");
  });
});
