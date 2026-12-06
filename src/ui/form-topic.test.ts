import { describe, expect, it } from "vitest";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { DISPLAYED_MISSION_TYPES } from "@/domain/displayed-mission-types.ts";
import { PUBLIC_ATLAS } from "@/domain/test-atlas.fixture.ts";
import { formTopic } from "@/ui/form-topic.ts";
import { EN } from "@/ui/i18n/en.ts";

/** A general correction: no source, no city, no label. */
const GENERAL = { cityId: "", label: "", missionType: "", sourceId: "" };

/**
 * The topic for a corrections route suggesting this source's mission in this city.
 * @param mission The source's id, the city's id and the mission's type.
 * @param atlas The data, when not the test atlas.
 * @returns The topic.
 */
function topicFor(
  mission: Readonly<{
    sourceId: string;
    cityId: string;
    missionType: (typeof DISPLAYED_MISSION_TYPES)[number];
  }>,
  atlas: DisplayedAtlas = PUBLIC_ATLAS,
): ReturnType<typeof formTopic> {
  return formTopic({ page: "corrections", suggest: mission }, atlas, EN);
}

/** Belize's permanent mission in New York, which the test atlas shows. */
const BLZ_UN = {
  cityId: "us-new-york",
  missionType: "permanent_mission",
  sourceId: "BLZ",
} as const;

describe("corrections form topic", () => {
  it("names a shown mission's source and city from the data", () => {
    expect.hasAssertions();
    expect(topicFor(BLZ_UN)).toStrictEqual({
      ...BLZ_UN,
      label: "Map location: Belize in New York",
    });
  });

  it("says which mission when the country keeps two in the city", () => {
    expect.hasAssertions();
    const atlas: DisplayedAtlas = {
      ...PUBLIC_ATLAS,
      missions: [
        ...PUBLIC_ATLAS.missions,
        { cityId: "us-new-york", sourceId: "BLZ", status: "active", type: "embassy" },
      ],
    };
    expect(topicFor(BLZ_UN, atlas).label).toBe(
      `Map location: Belize · ${EN.missionKind("permanent_mission")} in New York`,
    );
  });

  it("tells every kind of diplomatic mission apart, so two in one city never read the same", () => {
    expect.hasAssertions();
    const labels = DISPLAYED_MISSION_TYPES.map((type) => EN.missionKind(type));
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("is a general correction with no suggestion, and for other pages", () => {
    expect.hasAssertions();
    expect([
      formTopic({ page: "corrections" }, PUBLIC_ATLAS, EN),
      formTopic({ page: "credits" }, PUBLIC_ATLAS, EN),
    ]).toStrictEqual([GENERAL, GENERAL]);
  });

  it("never names a mission the site does not show, or an unknown source, city or type", () => {
    expect.hasAssertions();
    expect([
      // Toronto holds only Jamaica's consulate general, which the site does not show.
      topicFor({ cityId: "ca-toronto", missionType: "embassy", sourceId: "JAM" }),
      topicFor({ ...BLZ_UN, sourceId: "XYZ" }),
      topicFor({ ...BLZ_UN, cityId: "zz-nowhere" }),
      // Belize keeps no mission in Rabat, and no embassy in New York.
      topicFor({ ...BLZ_UN, cityId: "ma-rabat" }),
      topicFor({ ...BLZ_UN, missionType: "embassy" }),
    ]).toStrictEqual([GENERAL, GENERAL, GENERAL, GENERAL, GENERAL]);
  });
});
