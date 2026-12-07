import { describe, expect, it } from "vitest";

import { correctionEmail } from "@/domain/correction-email.ts";
import type { Correction } from "@/domain/correction.ts";

/** A map-location correction with every field filled in. */
const FULL: Correction = {
  cityId: "ca-ottawa",
  evidence: "https://mfaft.gov.jm/missions",
  message: "The High Commission moved to a new address.",
  missionType: "high_commission",
  name: "Desk officer",
  sourceId: "JAM",
  topic: "map-location",
};

describe("correction email", () => {
  it("writes a map-location correction as plain text", () => {
    expect.hasAssertions();
    const email = correctionEmail(FULL);
    expect(email.subject).toBe("[Missions map] Map location: JAM high_commission in ca-ottawa");
    expect(email.text).toBe(
      [
        "Name: Desk officer",
        "Topic: map-location",
        "Source: JAM",
        "City: ca-ottawa",
        "Mission type: high_commission",
        "(Source, city and type match a diplomatic mission the site shows.)",
        "Evidence: https://mfaft.gov.jm/missions",
        "",
        "The High Commission moved to a new address.",
      ].join("\n"),
    );
  });

  it("says when a general correction leaves out a name and a source", () => {
    expect.hasAssertions();
    const email = correctionEmail({
      ...FULL,
      cityId: "",
      evidence: "",
      missionType: "",
      name: "",
      sourceId: "",
      topic: "general",
    });
    expect(email.subject).toBe("[Missions map] Correction");
    expect(email.text).toContain("Name: (no name given)");
    expect(email.text).toContain("Evidence: (none given)");
    expect(email.text).not.toContain("Source:");
  });
});
