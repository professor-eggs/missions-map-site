import { describe, expect, it } from "vitest";

import { showsMission } from "./shows-mission.ts";
import { PUBLIC_ATLAS } from "./test-atlas.fixture.ts";

describe("showsMission", () => {
  it("is true only for a source, city and type the public data shows", () => {
    expect.hasAssertions();
    const shown = {
      cityId: "us-new-york",
      missionType: "permanent_mission",
      sourceId: "BLZ",
    } as const;
    expect([
      showsMission(PUBLIC_ATLAS, shown),
      showsMission(PUBLIC_ATLAS, { ...shown, missionType: "embassy" }),
      showsMission(PUBLIC_ATLAS, { ...shown, cityId: "ca-toronto", sourceId: "JAM" }),
      showsMission(PUBLIC_ATLAS, { ...shown, cityId: "co-bogota", missionType: "embassy" }),
      showsMission(PUBLIC_ATLAS, { ...shown, cityId: "xx-nowhere" }),
    ]).toStrictEqual([true, false, false, false, false]);
  });
});
