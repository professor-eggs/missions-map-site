import { describe, expect, it } from "vitest";

import { buildMatrix } from "@/domain/build-matrix.ts";
import { PUBLIC_ATLAS } from "@/domain/test-atlas.fixture.ts";

import { homeModel } from "./home-model.ts";

const MODEL = homeModel(buildMatrix(PUBLIC_ATLAS));

describe("home model", () => {
  it("has one dot per city in the table", () => {
    expect.hasAssertions();
    const rows = MODEL.matrix.groups.flatMap((group) => group.rows.map((row) => row.city.id));
    expect(MODEL.dots.map((dot) => dot.city.id)).toStrictEqual(rows);
  });

  it("counts countries and names organisations from the data, only those with a mission", () => {
    expect.hasAssertions();
    expect(MODEL.organizations).toStrictEqual(["OECS"]);
    expect(MODEL.countries).toBe(new Set(["BLZ", "JAM"]).size);
  });
});
