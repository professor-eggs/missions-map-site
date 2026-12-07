import { describe, expect, it } from "vitest";

import type { DisplayedMission } from "@/domain/displayed-atlas.ts";
import { testCity, testSource } from "@/domain/test-atlas.fixture.ts";

import { missionLink } from "./mission-link.ts";

const BASE = {
  cityId: "us-washington-d-c",
  id: "test",
  sourceId: "JAM",
  status: "active",
} as const;

describe("mission link", () => {
  it("links each of a country's two pinned diplomatic missions in one city to its own place", () => {
    expect.hasAssertions();
    const source = testSource("JAM");
    const city = testCity("us-washington-d-c");
    const embassy: DisplayedMission = { ...BASE, googlePlaceId: "place-a", type: "embassy" };
    const mission: DisplayedMission = {
      ...BASE,
      googlePlaceId: "place-b",
      type: "permanent_mission",
    };
    const links = [embassy, mission].map((each) => missionLink(source, each, city));
    expect(links.map((link) => link.kind)).toStrictEqual(["maps", "maps"]);
    expect(links.map((link) => link.query)).toStrictEqual([
      `Embassy of ${source.name}, ${city.name}, ${city.countryName}`,
      `Permanent Mission of ${source.name}, ${city.name}, ${city.countryName}`,
    ]);
  });

  it("asks for a location instead of linking to Google's guess when there is no place id", () => {
    expect.hasAssertions();
    const source = testSource("JAM");
    const city = testCity("us-washington-d-c");
    const link = missionLink(source, { ...BASE, type: "embassy" }, city);
    expect(link).toStrictEqual({
      kind: "suggest",
      query: `Embassy of ${source.name}, ${city.name}, ${city.countryName}`,
    });
  });
});
