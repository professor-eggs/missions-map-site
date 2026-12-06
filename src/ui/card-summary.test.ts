import { describe, expect, it } from "vitest";

import { testCity, testSource } from "@/domain/test-atlas.fixture.ts";
import { cardSummary } from "@/ui/card-summary.ts";
import { EN } from "@/ui/i18n/en.ts";

describe("cardSummary", () => {
  it("names an organisation by its full name only, with no badge text run in", () => {
    expect.hasAssertions();
    const source = testSource("OECS");
    const cities = [testCity("us-washington-d-c")];
    expect(cardSummary({ cities, kind: "country", source }, EN)).toStrictEqual({
      sub: EN.countryCities(1),
      title: source.name,
    });
  });

  it("names a city with its country underneath", () => {
    expect.hasAssertions();
    const city = testCity("us-washington-d-c");
    expect(cardSummary({ city, entries: [], kind: "city" }, EN)).toStrictEqual({
      sub: city.countryName,
      title: city.name,
    });
  });

  it("is empty with no card open", () => {
    expect.hasAssertions();
    expect(cardSummary({ kind: "none" }, EN)).toStrictEqual({ sub: "", title: "" });
  });
});
