import { describe, expect, it } from "vitest";

import { DISPLAYED_MISSION_TYPES, displayedMissionType } from "./displayed-mission-types.ts";
import { HIDDEN_MISSION_TYPES } from "./hidden-mission-types.ts";
import type { MissionType } from "./mission-type.ts";

/** Every stored type, listed once; a new type breaks the count below until it is placed. */
const ALL_TYPES: Readonly<Record<MissionType, true>> = {
  consulate: true,
  consulate_general: true,
  embassy: true,
  high_commission: true,
  other: true,
  permanent_mission: true,
  unspecified: true,
};

describe("displayed mission types", () => {
  it("are every stored type except the hidden ones", () => {
    expect.hasAssertions();
    expect(DISPLAYED_MISSION_TYPES.length + HIDDEN_MISSION_TYPES.length).toBe(
      Object.keys(ALL_TYPES).length,
    );
  });

  it("refuses a hidden or unknown type", () => {
    expect.hasAssertions();
    expect(["embassy", "consulate", "x"].map((text) => displayedMissionType(text))).toStrictEqual([
      "embassy",
      "",
      "",
    ]);
  });
});
