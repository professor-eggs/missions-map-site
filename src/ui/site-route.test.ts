import { describe, expect, it } from "vitest";

import { PUBLIC_ATLAS } from "@/domain/test-atlas.fixture.ts";
import { knownRoute } from "@/ui/site-route.ts";

describe("known route", () => {
  it("keeps home, About, the sources page, and cities and countries the data has", () => {
    expect.hasAssertions();
    const routes = [
      { page: "about" },
      { page: "credits" },
      { page: "home", selection: {} },
      { page: "home", selection: { cityId: "us-new-york", sourceId: "JAM" } },
      { page: "home", selection: { sourceId: "OECS" } },
    ] as const;
    for (const route of routes) {
      expect(knownRoute(route, PUBLIC_ATLAS)).toStrictEqual(route);
    }
  });

  it("turns an unknown city or country into not found", () => {
    expect.hasAssertions();
    const routes = [
      { page: "home", selection: { cityId: "xx-nowhere" } },
      { page: "home", selection: { sourceId: "XXX" } },
      { page: "home", selection: { cityId: "us-new-york", sourceId: "XXX" } },
      { page: "home", selection: { cityId: "ma-rabat", sourceId: "JAM" } },
    ] as const;
    for (const route of routes) {
      expect(knownRoute(route, PUBLIC_ATLAS)).toStrictEqual({ page: "not-found" });
    }
  });
});
