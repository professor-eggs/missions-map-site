import { describe, expect, it } from "vitest";

import type { GlobeScene } from "@/domain/globe-scene-data.ts";

import { globeMarks } from "./globe-marks.ts";

const BELMOPAN = { lat: 17.25, lng: -88.77, name: "Belmopan" };
const MEXICO = { lat: 19.43, lng: -99.13, name: "Mexico City" };
const LONDON = { lat: 51.51, lng: -0.13, name: "London" };

/**
 * A scene from Belmopan out to London, then Mexico City, in table order.
 * @param origin Whether the source has a stored seat.
 * @returns The scene.
 */
function scene(origin: boolean): GlobeScene {
  return {
    detail: "",
    direction: "out",
    ends: [
      { detail: "United Kingdom", id: "gb-london", kind: "city", name: "London", place: LONDON },
      { detail: "Mexico", id: "mx-mexico-city", kind: "city", name: "Mexico City", place: MEXICO },
    ],
    id: "BLZ",
    title: "Belize",
    ...(origin ? { origin: BELMOPAN } : {}),
  };
}

describe("globeMarks", () => {
  it("launches the nearest line first, and each line carries its own end", () => {
    expect.hasAssertions();
    const marks = globeMarks(scene(true));
    expect(marks.arcs.map((arc) => arc.end)).toStrictEqual([
      [MEXICO.lng, MEXICO.lat],
      [LONDON.lng, LONDON.lat],
    ]);
    expect(marks.arcs[0]?.points[0]).toStrictEqual([BELMOPAN.lng, BELMOPAN.lat]);
    expect(marks.origin).toStrictEqual([BELMOPAN.lng, BELMOPAN.lat]);
  });

  it("draws dots with no lines when the source has no stored seat", () => {
    expect.hasAssertions();
    const seatless = scene(false);
    const marks = globeMarks(seatless);
    expect(marks.arcs).toStrictEqual([]);
    expect(marks.ends).toHaveLength(seatless.ends.length);
    expect(marks.origin).toBeUndefined();
  });

  it("shows the ends' dots first only when the lines leave them", () => {
    expect.hasAssertions();
    const arriving = globeMarks({ ...scene(true), direction: "in" });
    expect(arriving.endsFirst).toBe(true);
    expect(arriving.arcs[0]?.points[0]).toStrictEqual([MEXICO.lng, MEXICO.lat]);
    expect(globeMarks(scene(true)).endsFirst).toBe(false);
  });
});
