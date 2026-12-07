import { describe, expect, it } from "vitest";

import { publishAtlas } from "./publish-atlas.ts";
import { PUBLIC_ATLAS, TEST_ATLAS, publishForTest } from "./test-atlas.fixture.ts";

describe("publishAtlas", () => {
  it("keeps only active missions that are not consulates", () => {
    expect.hasAssertions();
    const kept = PUBLIC_ATLAS.missions.map((mission) => `${mission.status} ${mission.type}`);
    expect(new Set(kept)).toStrictEqual(
      new Set(["active embassy", "active high_commission", "active permanent_mission"]),
    );
  });

  it("leaves out cities with no displayed mission", () => {
    expect.hasAssertions();
    expect(PUBLIC_ATLAS.cities.map((city) => city.id)).not.toContain("ca-toronto");
  });

  it("refuses to publish a data set that does not validate", () => {
    expect.hasAssertions();
    const published = publishAtlas({ ...TEST_ATLAS, updatedOn: "soon" });
    expect(published).toStrictEqual({
      ok: false,
      problems: ["updatedOn is not an ISO date: soon"],
    });
  });

  it("refuses a labelled row that would show a post accredited to the host country", () => {
    expect.hasAssertions();
    const embassy = {
      cityId: "us-new-york",
      sourceId: "BLZ",
      status: "active",
      type: "embassy",
    } as const;
    const published = publishAtlas({ ...TEST_ATLAS, missions: [...TEST_ATLAS.missions, embassy] });
    expect(published).toStrictEqual({
      ok: false,
      problems: ["City us-new-york is labelled with an organisation but shows a embassy of BLZ"],
    });
  });

  it("copies only public fields, so extra fields from the data layer never leak", () => {
    expect.hasAssertions();
    const missions = TEST_ATLAS.missions.map((mission) => ({ ...mission, notes: "internal" }));
    const cities = TEST_ATLAS.cities.map((city) => ({ ...city, notes: "internal" }));
    const published = publishForTest({ ...TEST_ATLAS, cities, missions });
    expect(JSON.stringify(published)).not.toContain("internal");
  });
});
