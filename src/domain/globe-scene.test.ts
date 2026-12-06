import { describe, expect, it } from "vitest";

import { buildMatrix } from "./build-matrix.ts";
import type { GlobeChoice, GlobeScene } from "./globe-scene-data.ts";
import { allCitiesScene, globeScene } from "./globe-scene.ts";
import { PUBLIC_ATLAS } from "./test-atlas.fixture.ts";

const MATRIX = buildMatrix(PUBLIC_ATLAS);

/**
 * The scene for a choice the fixture has.
 * @param choice The source or city.
 * @returns The scene.
 * @throws {Error} When the fixture lacks the choice.
 */
function sceneOf(choice: GlobeChoice): GlobeScene {
  const scene = globeScene(MATRIX, choice);
  if (scene === false) {
    throw new Error("The fixture has no such choice");
  }
  return scene;
}

describe("globeScene", () => {
  it("runs a country's diplomatic missions out from its capital, in table order", () => {
    expect.hasAssertions();
    const scene = sceneOf({ kind: "source", sourceId: "BLZ" });
    expect(scene.origin?.name).toBe("Belmopan");
    expect(scene.ends.map((end) => end.id)).toStrictEqual([
      "us-new-york",
      "us-washington-d-c",
      "br-brasilia",
      "sv-san-salvador",
    ]);
  });

  it("names each city's country, not its row label, so the table never calls an organisation a country", () => {
    expect.hasAssertions();
    const scene = sceneOf({ kind: "source", sourceId: "BLZ" });
    expect(scene.ends[0]).toMatchObject({ detail: "United States", name: "New York" });
    expect(sceneOf({ cityId: "us-new-york", kind: "city" }).detail).toBe("United States");
  });

  it("draws no origin for the OECS, whose seat is not stored", () => {
    expect.hasAssertions();
    const scene = sceneOf({ kind: "source", sourceId: "OECS" });
    expect(scene.origin).toBeUndefined();
    expect(scene.ends.map((end) => end.id)).toStrictEqual(["ma-rabat"]);
  });

  it("runs a city's diplomatic missions in from each country's capital", () => {
    expect.hasAssertions();
    const scene = sceneOf({ cityId: "us-new-york", kind: "city" });
    expect(scene.direction).toBe("in");
    expect(scene.ends.map((end) => [end.id, end.place?.name])).toStrictEqual([
      ["BLZ", "Belmopan"],
      ["JAM", "Kingston"],
    ]);
  });

  it("shows nothing for a choice the matrix does not have", () => {
    expect.hasAssertions();
    expect(globeScene(MATRIX, { cityId: "ca-toronto", kind: "city" })).toBe(false);
    expect(globeScene(MATRIX, { kind: "source", sourceId: "XXX" })).toBe(false);
  });
});

describe("allCitiesScene", () => {
  it("shows every city in the table as a dot, with no origin and so no lines", () => {
    expect.hasAssertions();
    const matrix = buildMatrix(PUBLIC_ATLAS);
    const scene = allCitiesScene(matrix);
    expect(scene.origin).toBeUndefined();
    expect(scene.ends.map((end) => end.id)).toStrictEqual(
      matrix.groups.flatMap((group) => group.rows.map((row) => row.city.id)),
    );
  });
});
