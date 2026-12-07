import { describe, expect, it } from "vitest";

import type { Atlas } from "./atlas.ts";
import { buildMatrix } from "./build-matrix.ts";
import { PUBLIC_ATLAS, TEST_ATLAS, publishForTest } from "./test-atlas.fixture.ts";

/** Displayed pairs in the fixture: every tick in the "ticks only displayed missions" test. */
const DISPLAYED_PAIRS = 8;

/**
 * City ids per region id, in display order.
 * @param atlas The data set.
 * @returns Pairs of region id and city ids.
 */
function layout(atlas: Atlas): readonly (readonly [string, readonly string[]])[] {
  return buildMatrix(publishForTest(atlas)).groups.map((group) => [
    group.region.id,
    group.rows.map((row) => row.city.id),
  ]);
}

describe("buildMatrix", () => {
  it("orders sources by column order", () => {
    expect.hasAssertions();
    const ids = buildMatrix(PUBLIC_ATLAS).sources.map((source) => source.id);
    expect(ids).toStrictEqual(["BLZ", "JAM", "OECS"]);
  });

  it("groups by region in region order, cities A to Z, hidden-only cities left out", () => {
    expect.hasAssertions();
    expect(layout(TEST_ATLAS)).toStrictEqual([
      ["north-america", ["us-new-york", "us-washington-d-c"]],
      ["latin-america", ["co-bogota", "br-brasilia", "sv-san-salvador"]],
      ["africa", ["ma-rabat"]],
      ["caribbean", ["ag-saint-johns"]],
    ]);
  });

  it("ticks only displayed missions: no closed or consulate posts", () => {
    expect.hasAssertions();
    const rows = buildMatrix(PUBLIC_ATLAS).groups.flatMap((group) => group.rows);
    const ticks = Object.fromEntries(
      rows.map((row) => [row.city.id, [...row.sourceIds].toSorted()]),
    );
    expect(ticks).toStrictEqual({
      "ag-saint-johns": ["JAM"],
      "br-brasilia": ["BLZ"],
      "co-bogota": ["JAM"],
      "ma-rabat": ["OECS"],
      "sv-san-salvador": ["BLZ"],
      "us-new-york": ["BLZ", "JAM"],
      "us-washington-d-c": ["BLZ"],
    });
  });

  it("counts cities per source and pairs overall", () => {
    expect.hasAssertions();
    const matrix = buildMatrix(PUBLIC_ATLAS);
    expect(Object.fromEntries(matrix.totals)).toStrictEqual({ BLZ: 4, JAM: 3, OECS: 1 });
    expect(matrix.total).toBe(DISPLAYED_PAIRS);
  });

  it("returns an empty matrix for an empty data set", () => {
    expect.hasAssertions();
    const matrix = buildMatrix(publishForTest({ ...TEST_ATLAS, cities: [], missions: [] }));
    expect(matrix.groups).toStrictEqual([]);
    expect(matrix.total).toBe(0);
  });
});
