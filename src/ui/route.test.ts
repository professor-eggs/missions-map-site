import { describe, expect, it } from "vitest";

import { parseRoute, routePath, withMovedSection } from "@/ui/route.ts";

describe("parseRoute", () => {
  it("reads the home page with nothing open", () => {
    expect.hasAssertions();
    expect(parseRoute("/", "")).toStrictEqual({ page: "home", selection: {} });
  });

  it("reads a city, alone or opened from a country view", () => {
    expect.hasAssertions();
    expect(parseRoute("/city/jm-kingston", "")).toStrictEqual({
      page: "home",
      selection: { cityId: "jm-kingston" },
    });
    expect(parseRoute("/city/us-new-york/", "?from=jam")).toStrictEqual({
      page: "home",
      selection: { cityId: "us-new-york", sourceId: "JAM" },
    });
  });

  it("reads a country view, the about page and the sources page", () => {
    expect.hasAssertions();
    expect(parseRoute("/from/oecs", "")).toStrictEqual({
      page: "home",
      selection: { sourceId: "OECS" },
    });
    expect(parseRoute("/about/", "")).toStrictEqual({ page: "about" });
    expect(parseRoute("/credits", "")).toStrictEqual({ page: "credits" });
  });
});

describe("parseRoute for unknown addresses", () => {
  it("calls anything else not found", () => {
    expect.hasAssertions();
    for (const path of [
      "/city",
      "/city/a/b",
      "/elsewhere",
      "/about/more",
      "/credits/more",
      "/city/%E0%A4%A",
      "/constructor",
      "/globe/more",
    ]) {
      expect(parseRoute(path, "")).toStrictEqual({ page: "not-found" });
    }
  });
});

describe("parseRoute for the globe view", () => {
  it("shows the globe unless the query asks for the flat map", () => {
    expect.hasAssertions();
    expect(parseRoute("/", "?view=globe")).toStrictEqual({ page: "home", selection: {} });
    expect(parseRoute("/", "?view=map")).toStrictEqual({
      map: true,
      page: "home",
      selection: {},
    });
    expect(parseRoute("/city/us-new-york", "?from=jam&view=map")).toStrictEqual({
      map: true,
      page: "home",
      selection: { cityId: "us-new-york", sourceId: "JAM" },
    });
    expect(parseRoute("/about", "?view=map")).toStrictEqual({ page: "about" });
  });

  it("opens the old globe page's links on home with the globe showing", () => {
    expect.hasAssertions();
    expect(parseRoute("/globe", "")).toStrictEqual({ page: "home", selection: {} });
    expect(parseRoute("/globe", "?from=jam")).toStrictEqual({
      page: "home",
      selection: { sourceId: "JAM" },
    });
    expect(parseRoute("/globe", "?city=US-New-York&from=jam")).toStrictEqual({
      page: "home",
      selection: { cityId: "us-new-york", sourceId: "JAM" },
    });
  });
});

describe("routePath", () => {
  it("writes each route back to the URL it was read from", () => {
    expect.hasAssertions();
    for (const [path, search] of [
      ["/", ""],
      ["/city/jm-kingston", ""],
      ["/city/us-new-york", "?from=jam"],
      ["/from/oecs", ""],
      ["/about", ""],
      ["/credits", ""],
      ["/", "?view=map"],
      ["/from/jam", "?view=map"],
      ["/city/us-new-york", "?from=jam&view=map"],
      ["/corrections", ""],
      ["/corrections", "?city=us-new-york&source=blz&suggest=map-location&type=permanent_mission"],
    ] as const) {
      expect(routePath(parseRoute(path, search))).toBe(`${path}${search}`);
    }
  });
});

describe("parseRoute for the corrections page", () => {
  it("reads the corrections page, with a map-location suggestion only when it is whole", () => {
    expect.hasAssertions();
    expect(parseRoute("/corrections", "")).toStrictEqual({ page: "corrections" });
    expect(
      parseRoute(
        "/corrections",
        "?city=us-new-york&source=blz&suggest=map-location&type=permanent_mission",
      ),
    ).toStrictEqual({
      page: "corrections",
      suggest: { cityId: "us-new-york", missionType: "permanent_mission", sourceId: "BLZ" },
    });
    expect(parseRoute("/corrections", "?source=blz&suggest=map-location")).toStrictEqual({
      page: "corrections",
    });
    expect(
      parseRoute("/corrections", "?city=ca-toronto&source=jam&suggest=map-location&type=consulate"),
    ).toStrictEqual({ page: "corrections" });
    expect(
      parseRoute(
        "/about",
        "?city=us-new-york&source=blz&suggest=map-location&type=permanent_mission",
      ),
    ).toStrictEqual({ page: "about" });
  });
});

describe("withMovedSection", () => {
  it("sends About's old sections to the pages they moved to, and nothing else", () => {
    expect.hasAssertions();
    expect(withMovedSection({ page: "about" }, "sources")).toStrictEqual({ page: "credits" });
    expect(withMovedSection({ page: "about" }, "licence")).toStrictEqual({ page: "credits" });
    expect(withMovedSection({ page: "about" }, "corrections")).toStrictEqual({
      page: "corrections",
    });
    expect(withMovedSection({ page: "about" }, "what")).toStrictEqual({ page: "about" });
    expect(withMovedSection({ page: "home", selection: {} }, "sources")).toStrictEqual({
      page: "home",
      selection: {},
    });
  });
});
