import { describe, expect, it } from "vitest";

import { testCity, testSource } from "@/domain/test-atlas.fixture.ts";

import { cityTarget, countryTarget } from "./home-map-content.ts";

describe("camera targets", () => {
  it("hangs a country's card from its capital", () => {
    expect.hasAssertions();
    const jamaica = testSource("JAM");
    expect(countryTarget(jamaica)).toStrictEqual({
      anchor: [jamaica.capital?.lng, jamaica.capital?.lat],
      key: "country:JAM",
      zoom: "country",
    });
  });

  it("docks the OECS card, which has no capital", () => {
    expect.hasAssertions();
    expect(countryTarget(testSource("OECS"))).toStrictEqual({
      key: "country:OECS",
      zoom: "country",
    });
  });

  it("hangs a city's card from the city", () => {
    expect.hasAssertions();
    const city = testCity("us-new-york");
    expect(cityTarget(city)).toStrictEqual({
      anchor: [city.lng, city.lat],
      key: "city:us-new-york",
      zoom: "city",
    });
  });
});
