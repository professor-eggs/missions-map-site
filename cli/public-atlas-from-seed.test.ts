import path from "node:path";

import { describe, expect, it } from "vitest";

import { loadPublicAtlas } from "@/data/load-public-atlas.ts";
import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";

import { seededDatabase } from "./seeded-database.ts";

const ROOT = path.join(import.meta.dirname, "..");
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/u;

/**
 * The public atlas the seed produces through the data layer.
 * @returns The atlas.
 * @throws {Error} Listing the problems, when the seed does not load.
 */
async function publicSeed(): Promise<DisplayedAtlas> {
  const loaded = await loadPublicAtlas(await seededDatabase(ROOT));
  if (!loaded.ok) {
    throw new Error(loaded.problems.join("\n"));
  }
  return loaded.atlas;
}

describe("the seed through the data layer", () => {
  it("loads, validates and publishes", async () => {
    expect.hasAssertions();
    const atlas = await publicSeed();
    expect(atlas.missions.length).toBeGreaterThan(0);
  });

  it("labels the New York row with the organisation it hosts", async () => {
    expect.hasAssertions();
    const atlas = await publicSeed();
    const newYork = atlas.cities.find((city) => city.id === "us-new-york");
    expect(newYork?.label).toBe("United Nations");
  });

  it("never publishes a consulate", async () => {
    expect.hasAssertions();
    const atlas = await publicSeed();
    const consulates = atlas.missions.filter((mission) => mission.type.startsWith("consulate"));
    expect(consulates).toStrictEqual([]);
  });

  it("dates the data by its newest verification", async () => {
    expect.hasAssertions();
    const atlas = await publicSeed();
    expect(atlas.updatedOn).toMatch(ISO_DATE);
  });
});
