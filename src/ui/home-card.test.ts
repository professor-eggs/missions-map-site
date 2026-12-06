import { describe, expect, it } from "vitest";

import { buildMatrix } from "@/domain/build-matrix.ts";
import { PUBLIC_ATLAS } from "@/domain/test-atlas.fixture.ts";

import { homeCard } from "./home-card.ts";
import { homeModel } from "./home-model.ts";

const MODEL = homeModel(buildMatrix(PUBLIC_ATLAS));

describe("home card", () => {
  it("shows nothing when nothing is open", () => {
    expect.hasAssertions();
    expect(homeCard(MODEL, PUBLIC_ATLAS, {}).kind).toBe("none");
  });

  it("shows a country's cities in table order", () => {
    expect.hasAssertions();
    const card = homeCard(MODEL, PUBLIC_ATLAS, { sourceId: "JAM" });
    const expected = MODEL.dots.filter((dot) => dot.sourceIds.has("JAM")).map((dot) => dot.city.id);
    expect(card).toMatchObject({ cities: expected.map((id) => ({ id })), kind: "country" });
  });

  it("shows a city's card over its country view", () => {
    expect.hasAssertions();
    const card = homeCard(MODEL, PUBLIC_ATLAS, { cityId: "us-new-york", sourceId: "JAM" });
    expect(card).toMatchObject({ city: { id: "us-new-york" }, kind: "city" });
  });

  it("ignores ids that are not in the table", () => {
    expect.hasAssertions();
    expect(homeCard(MODEL, PUBLIC_ATLAS, { cityId: "xx-nowhere", sourceId: "XXX" }).kind).toBe(
      "none",
    );
  });
});
