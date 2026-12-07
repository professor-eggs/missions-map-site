import { describe, expect, it } from "vitest";

import { ATLAS_QUERIES } from "./atlas-queries.ts";
import type { AtlasRows } from "./atlas-rows.ts";
import { loadPublicAtlas } from "./load-public-atlas.ts";
import type { SqlSource } from "./sql-source.ts";

/** A city row that parses. */
const LONDON = {
  country_iso3: "GBR",
  country_name: "United Kingdom",
  id: "gb-london",
  lat: 51.5,
  lng: -0.12,
  name: "London",
  region_id: "europe",
};

/** A mission row that parses. */
const JAMAICA_IN_LONDON = {
  city_id: "gb-london",
  mission_type: "high_commission",
  source_id: "JAM",
  status: "active",
};

/** Rows that parse and validate: one region, source, city and mission. */
const GOOD_ROWS: AtlasRows = {
  cities: [LONDON],
  missions: [JAMAICA_IN_LONDON],
  regions: [{ id: "europe", name: "Europe", sort_order: 1 }],
  sources: [
    {
      capital_lat: 17.9771,
      capital_lng: -76.7674,
      capital_name: "Kingston",
      id: "JAM",
      kind: "state",
      name: "Jamaica",
      short_name: "Jamaica",
      sort_order: 1,
    },
  ],
  updatedOn: [
    { mission_type: "high_commission", status: "active", updated_on: "2026-12-01" },
    { mission_type: "consulate", status: "active", updated_on: "2026-12-09" },
    { mission_type: "embassy", status: "closed", updated_on: "2026-12-08" },
  ],
};

/**
 * A stand-in database that answers each atlas query with the given rows.
 * @param rows The rows per query.
 * @returns The database.
 */
function fakeDatabase(rows: AtlasRows): SqlSource {
  const bySql = new Map<string, readonly unknown[]>([
    [ATLAS_QUERIES.cities, rows.cities],
    [ATLAS_QUERIES.missions, rows.missions],
    [ATLAS_QUERIES.regions, rows.regions],
    [ATLAS_QUERIES.sources, rows.sources],
    [ATLAS_QUERIES.updatedOn, rows.updatedOn],
  ]);
  return {
    prepare: (sql) => ({
      all: async () => ({ results: await Promise.resolve(bySql.get(sql) ?? []) }),
    }),
  };
}

describe("loadPublicAtlas", () => {
  it("publishes good rows as domain types", async () => {
    expect.hasAssertions();
    await expect(loadPublicAtlas(fakeDatabase(GOOD_ROWS))).resolves.toMatchObject({
      atlas: {
        cities: [{ id: "gb-london", name: "London", regionId: "europe" }],
        missions: [{ cityId: "gb-london", sourceId: "JAM", type: "high_commission" }],
      },
      ok: true,
    });
  });

  it("dates the data by displayed missions only", async () => {
    expect.hasAssertions();
    await expect(loadPublicAtlas(fakeDatabase(GOOD_ROWS))).resolves.toMatchObject({
      atlas: { updatedOn: "2026-12-01" },
    });
  });
});

describe("loadPublicAtlas with bad rows", () => {
  it("reports a label whose organisation has no location in the city", async () => {
    expect.hasAssertions();
    const cities = [{ ...LONDON, label_organization_id: "un" }];
    await expect(loadPublicAtlas(fakeDatabase({ ...GOOD_ROWS, cities }))).resolves.toStrictEqual({
      ok: false,
      problems: ["cities row 1: label organisation un has no location there"],
    });
  });

  it("reports an optional field that is not text", async () => {
    expect.hasAssertions();
    const missions = [{ ...JAMAICA_IN_LONDON, joint_mission: 7 }];
    await expect(loadPublicAtlas(fakeDatabase({ ...GOOD_ROWS, missions }))).resolves.toStrictEqual({
      ok: false,
      problems: ["missions row 1: joint_mission is not text"],
    });
  });

  it("refuses an unknown mission type instead of showing it", async () => {
    expect.hasAssertions();
    const missions = [{ ...JAMAICA_IN_LONDON, mission_type: "trade_office" }];
    await expect(loadPublicAtlas(fakeDatabase({ ...GOOD_ROWS, missions }))).resolves.toStrictEqual({
      ok: false,
      problems: ["missions row 1: unknown type trade_office or status active"],
    });
  });

  it("names the row and field of a value of the wrong type", async () => {
    expect.hasAssertions();
    const cities = [{ ...LONDON, lat: "51.5" }];
    await expect(loadPublicAtlas(fakeDatabase({ ...GOOD_ROWS, cities }))).resolves.toStrictEqual({
      ok: false,
      problems: ["cities row 1: lat is not a number"],
    });
  });

  it("reports a data set with no verification date", async () => {
    expect.hasAssertions();
    await expect(
      loadPublicAtlas(fakeDatabase({ ...GOOD_ROWS, updatedOn: [] })),
    ).resolves.toStrictEqual({
      ok: false,
      problems: ["No displayed mission has a verification date"],
    });
  });
});

describe("loadPublicAtlas with data that parses but does not validate", () => {
  it("passes the domain's validation problems through", async () => {
    expect.hasAssertions();
    const missions = [{ ...JAMAICA_IN_LONDON, city_id: "fr-paris" }];
    await expect(loadPublicAtlas(fakeDatabase({ ...GOOD_ROWS, missions }))).resolves.toStrictEqual({
      ok: false,
      problems: ["Mission names an unknown city: fr-paris"],
    });
  });
});
