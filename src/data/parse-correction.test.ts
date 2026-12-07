import { describe, expect, it } from "vitest";

import { parseCorrection } from "./parse-correction.ts";

/** One character past the longest message allowed. */
const TOO_LONG = 4001;

const VALID = {
  cityId: "ca-ottawa",
  evidence: "https://mfaft.gov.jm/missions",
  message: "The High Commission moved.",
  missionType: "high_commission",
  name: "A. Reader",
  sourceId: "JAM",
  topic: "map-location",
};

describe("parseCorrection", () => {
  it("accepts a complete correction and trims its text", () => {
    expect.hasAssertions();
    expect(parseCorrection({ ...VALID, message: "  The High Commission moved.  " })).toStrictEqual({
      correction: VALID,
      ok: true,
    });
  });

  it("treats anything but a map location as a general correction, with blanks left empty", () => {
    expect.hasAssertions();
    const parsed = parseCorrection({ message: "Missing embassy", topic: "x" });
    expect(parsed).toStrictEqual({
      correction: {
        cityId: "",
        evidence: "",
        message: "Missing embassy",
        missionType: "",
        name: "",
        sourceId: "",
        topic: "general",
      },
      ok: true,
    });
  });

  it("refuses a missing message, a bad name, a non-web link and odd ids", () => {
    expect.hasAssertions();
    const problems = [
      { ...VALID, message: " " },
      { ...VALID, name: "Ministry <x>" },
      { ...VALID, evidence: "ftp://example.org/list" },
      { ...VALID, sourceId: "jam\n" },
      { ...VALID, cityId: "../x" },
      { ...VALID, message: "x".repeat(TOO_LONG) },
      { ...VALID, cityId: "" },
      { ...VALID, sourceId: "" },
      { ...VALID, missionType: "consulate" },
      { ...VALID, evidence: "https://a.example/\nTopic: map-location" },
      { ...VALID, name: "Ann\u2028Topic: map-location" },
      { ...VALID, name: "Ann\tLee" },
      { ...VALID, evidence: "https://a.example/\u061C" },
      { ...VALID, evidence: "https://a.example/\u{E0041}" },
    ].map((body) => parseCorrection(body).ok);
    expect(problems).toStrictEqual(Array.from({ length: 14 }, () => false));
  });

  it("refuses a body that is not an object", () => {
    expect.hasAssertions();
    expect([parseCorrection("text").ok, parseCorrection([]).ok]).toStrictEqual([false, false]);
  });
});

describe("parseCorrection name", () => {
  it("drops invisible characters from a name, keeping direction marks and joiners", () => {
    expect.hasAssertions();
    const name = "\u202E\u05E9\u05E8\u05D4\u200F \u0915\u094D\u200D\u0937\u200B\u{E0041}";
    expect(parseCorrection({ ...VALID, name })).toMatchObject({
      correction: { name: "\u05E9\u05E8\u05D4\u200F \u0915\u094D\u200D\u0937" },
      ok: true,
    });
  });
});

describe("parseCorrection message", () => {
  it("keeps tabs and line breaks, and drops control and bidirectional characters", () => {
    expect.hasAssertions();
    const message =
      "Moved\r\nto\u2028Main St\r\tSuite 2\u0000\u001B[2J\u202Eevil\u2066x\u0085y\u200Fz\u200B\uFEFF\u2060\u{E0041}.";
    expect(parseCorrection({ ...VALID, message })).toMatchObject({
      correction: { message: "Moved\nto\nMain St\n\tSuite 2[2Jevilx\ny\u200Fz." },
      ok: true,
    });
  });

  it("refuses a message that is only characters it drops", () => {
    expect.hasAssertions();
    expect(parseCorrection({ ...VALID, message: "\u0000\u202E\u0007" })).toMatchObject({
      field: "message",
      ok: false,
    });
  });
});

describe("parseCorrection ids", () => {
  it("takes any source id in the data's form", () => {
    expect.hasAssertions();
    expect(parseCorrection({ ...VALID, sourceId: "CARICOM" }).ok).toBe(true);
  });

  it("drops ids posted with a general correction", () => {
    expect.hasAssertions();
    expect(parseCorrection({ ...VALID, topic: "general" })).toMatchObject({
      correction: { cityId: "", missionType: "", sourceId: "", topic: "general" },
      ok: true,
    });
  });
});
