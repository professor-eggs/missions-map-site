import { describe, expect, it } from "vitest";

import { NOTHING, selectCity, selectCountry } from "./selection.ts";

const JAMAICA_HOSTED = new Set(["JAM", "BLZ"]);
const OTHERS_HOSTED = new Set(["BLZ"]);

describe("selectCity", () => {
  it("opens a city on its own", () => {
    expect.hasAssertions();
    const pick = { cityId: "gb-london", fromCountryCard: false, hostedSources: JAMAICA_HOSTED };
    expect(selectCity(NOTHING, pick)).toStrictEqual({ cityId: "gb-london" });
  });

  it("keeps the country view for a city holding one of its diplomatic missions", () => {
    expect.hasAssertions();
    const pick = { cityId: "gb-london", fromCountryCard: false, hostedSources: JAMAICA_HOSTED };
    expect(selectCity({ sourceId: "JAM" }, pick)).toStrictEqual({
      cityId: "gb-london",
      sourceId: "JAM",
    });
  });

  it("drops the country view for a city without one", () => {
    expect.hasAssertions();
    const pick = { cityId: "co-bogota", fromCountryCard: false, hostedSources: OTHERS_HOSTED };
    expect(selectCity({ sourceId: "JAM" }, pick)).toStrictEqual({ cityId: "co-bogota" });
  });

  it("closes an open city when it is picked again, back to its country view", () => {
    expect.hasAssertions();
    const pick = { cityId: "gb-london", fromCountryCard: false, hostedSources: JAMAICA_HOSTED };
    expect(selectCity({ cityId: "gb-london" }, pick)).toStrictEqual(NOTHING);
    expect(selectCity({ cityId: "gb-london", sourceId: "JAM" }, pick)).toStrictEqual({
      sourceId: "JAM",
    });
  });
});

describe("selectCountry", () => {
  it("opens a country view and closes it on a second click", () => {
    expect.hasAssertions();
    expect(selectCountry(NOTHING, "JAM")).toStrictEqual({ sourceId: "JAM" });
    expect(selectCountry({ sourceId: "JAM" }, "JAM")).toStrictEqual(NOTHING);
  });

  it("goes back to the country view from one of its cities", () => {
    expect.hasAssertions();
    expect(selectCountry({ cityId: "gb-london", sourceId: "JAM" }, "JAM")).toStrictEqual({
      sourceId: "JAM",
    });
  });
});
