import { describe, expect, it } from "vitest";

import { buildMatrix } from "@/domain/build-matrix.ts";
import { PUBLIC_ATLAS } from "@/domain/test-atlas.fixture.ts";
import { EN } from "@/ui/i18n/en.ts";

import { homeGlobeScene, seatNote, seatless } from "./globe-model.ts";

const MATRIX = buildMatrix(PUBLIC_ATLAS);

describe("homeGlobeScene", () => {
  it("shows an open city's missions arriving, even when it was opened from a country", () => {
    expect.hasAssertions();
    const scene = homeGlobeScene(MATRIX, { cityId: "us-new-york", sourceId: "BLZ" });
    expect(scene.direction).toBe("in");
    expect(scene.id).toBe("us-new-york");
  });

  it("shows an open country's missions leaving, and every city with nothing open", () => {
    expect.hasAssertions();
    expect(homeGlobeScene(MATRIX, { sourceId: "BLZ" }).direction).toBe("out");
    const all = homeGlobeScene(MATRIX, {});
    expect(all.origin).toBeUndefined();
    expect(all.ends).toHaveLength(MATRIX.groups.flatMap((group) => group.rows).length);
  });
});

describe("seatNote", () => {
  it("notes the OECS has no seat when it is open or among a city's, and nothing otherwise", () => {
    expect.hasAssertions();
    const note = "No seat is stored for the OECS, so it has no line on the globe.";
    const oecs = homeGlobeScene(MATRIX, { sourceId: "OECS" });
    expect(seatNote(seatless(MATRIX, oecs), EN)).toBe(note);
    const rabat = homeGlobeScene(MATRIX, { cityId: "ma-rabat" });
    expect(seatNote(seatless(MATRIX, rabat), EN)).toBe(note);
    expect(seatless(MATRIX, homeGlobeScene(MATRIX, {}))).toStrictEqual([]);
    expect(seatless(MATRIX, homeGlobeScene(MATRIX, { cityId: "us-new-york" }))).toStrictEqual([]);
  });
});
