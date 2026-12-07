import { describe, expect, it } from "vitest";

import { publicCopy } from "./redact.ts";

describe("the public copy of missions", () => {
  it("drops a mission's notes and its private evidence but keeps its public sources", () => {
    expect.hasAssertions();
    const publicSource = {
      checked_at: "2026-11-30",
      kind: "host_list",
      url: "https://example.gov/list",
    };
    const privateSource = {
      checked_at: "2026-12-01",
      kind: "other",
      url: "https://docs.google.com/spreadsheets/d/x",
    };
    const file = {
      missions: [
        {
          city_id: "be-brussels",
          evidence: [
            { ...publicSource, note: "Ministry list" },
            { ...privateSource, note: "Review" },
          ],
          notes: "Google: 1 Example St (OPERATIONAL)",
          status: "active",
        },
      ],
      source_id: "JAM",
    };
    expect(publicCopy("missions/JAM.json", file)).toStrictEqual({
      missions: [{ city_id: "be-brussels", evidence: [publicSource], status: "active" }],
      source_id: "JAM",
    });
  });
});

describe("the public copy of Google Maps evidence", () => {
  it("keeps only the record's own place id, never Google's name for the place", () => {
    expect.hasAssertions();
    const maps = "https://www.google.com/maps/search/?api=1&query=Embassy%20Listing";
    const links = [
      `${maps}&query_place_id=ChIJabc`,
      maps,
      `${maps}&query_place_id=ChIJother`,
      "https://WWW.Google.com./maps/search/?api=1&query=Listing&query_place_id=ChIJabc",
    ];
    const evidence = links.map((url) => ({ checked_at: "2026-11-30", kind: "google", url }));
    const file = {
      missions: [{ city_id: "be-brussels", evidence, google_place_id: "ChIJabc" }],
      source_id: "JAM",
    };
    const pinned = "https://www.google.com/maps/search/?api=1&query=ChIJabc&query_place_id=ChIJabc";
    const kept = { checked_at: "2026-11-30", kind: "google", url: pinned };
    expect(publicCopy("missions/JAM.json", file)).toStrictEqual({
      missions: [{ city_id: "be-brussels", evidence: [kept, kept], google_place_id: "ChIJabc" }],
      source_id: "JAM",
    });
  });
});

describe("missions with no public source", () => {
  it("names every mission with no public source at once", () => {
    expect.hasAssertions();
    const privateOnly = [
      { checked_at: "2026-12-01", kind: "other", url: "https://docs.google.com/x" },
    ];
    const file = {
      missions: [
        { city_id: "ch-geneva", evidence: privateOnly },
        { city_id: "be-brussels", evidence: privateOnly },
      ],
      source_id: "GRD",
    };
    expect(() => publicCopy("missions/GRD.json", file)).toThrow(
      "ch-geneva (left out: a link on docs.google.com); be-brussels (left out: a link on docs.google.com)",
    );
  });
});

describe("errors for missions with no public source", () => {
  it("names where refused links point, never their full address", () => {
    expect.hasAssertions();
    const evidence = [
      { kind: "news", url: "https://mfa.gov.xx//embassies" },
      { kind: "other", url: "https://docs.google.com/document/d/secret" },
      { kind: "news" },
    ];
    const file = { missions: [{ city_id: "ch-geneva", evidence }], source_id: "GRD" };
    expect(() => publicCopy("missions/GRD.json", file)).toThrow(
      "ch-geneva (left out: a link on mfa.gov.xx, a link on docs.google.com, (entry without a valid url))",
    );
  });

  it("says when a mission has no evidence at all", () => {
    expect.hasAssertions();
    const file = { missions: [{ city_id: "ch-geneva" }], source_id: "GRD" };
    expect(() => publicCopy("missions/GRD.json", file)).toThrow("ch-geneva (no evidence)");
  });

  it("leaves out a Maps link when the mission has no place id of its own", () => {
    expect.hasAssertions();
    const source = { checked_at: "2026-11-30", kind: "host_list", url: "https://example.gov/list" };
    const maps = {
      checked_at: "2026-11-30",
      kind: "google",
      url: "https://www.google.com/maps/search/?api=1&query=X&query_place_id=ChIJconsulate",
    };
    const file = {
      missions: [{ city_id: "us-new-york", evidence: [source, maps] }],
      source_id: "HTI",
    };
    expect(publicCopy("missions/HTI.json", file)).toStrictEqual({
      missions: [{ city_id: "us-new-york", evidence: [source] }],
      source_id: "HTI",
    });
  });
});

describe("the public copy of rejected claims", () => {
  it("keeps the claim's latest check date, private sources included", () => {
    expect.hasAssertions();
    const claims = [
      {
        city_name: "Geneva",
        evidence: [
          { checked_at: "2026-11-30", kind: "host_list", url: "https://example.gov/list" },
          { checked_at: "2026-12-01", kind: "other", url: "https://docs.google.com/x" },
        ],
        source_id: "GRD",
      },
    ];
    expect(publicCopy("rejected-claims.json", claims)).toStrictEqual([
      {
        checked_at: "2026-12-01",
        city_name: "Geneva",
        evidence: [
          { checked_at: "2026-11-30", kind: "host_list", url: "https://example.gov/list" },
        ],
        source_id: "GRD",
      },
    ]);
  });

  it("drops a rejected claim whose only source was private", () => {
    expect.hasAssertions();
    const claims = [
      {
        city_name: "Geneva",
        evidence: [{ checked_at: "2026-12-01", kind: "other", url: "https://docs.google.com/x" }],
        note: "Review",
        source_id: "GRD",
      },
    ];
    expect(publicCopy("rejected-claims.json", claims)).toStrictEqual([]);
  });

  it("refuses a mission with no public source", () => {
    expect.hasAssertions();
    const file = {
      missions: [
        {
          city_id: "ch-geneva",
          evidence: [{ checked_at: "2026-12-01", kind: "other", url: "https://docs.google.com/x" }],
        },
      ],
      source_id: "GRD",
    };
    expect(() => publicCopy("missions/GRD.json", file)).toThrow(/no public source/u);
  });
});

describe("the public copy of a reference file", () => {
  it("drops the notes of reference files", () => {
    expect.hasAssertions();
    const cities = [{ country_iso3: "MAR", lat: 23.7, lng: -15.9, name: "Dakhla", notes: "Why" }];
    expect(publicCopy("extra-cities.json", cities)).toStrictEqual([
      { country_iso3: "MAR", lat: 23.7, lng: -15.9, name: "Dakhla" },
    ]);
  });

  it("drops a capital's note but keeps its coordinates", () => {
    expect.hasAssertions();
    const capital = { lat: 52.37, lng: 4.89, name: "Amsterdam", note: "Constitutional" };
    const file = { _source: "Natural Earth", countries: [{ capital, iso3: "NLD" }] };
    expect(publicCopy("countries.json", file)).toStrictEqual({
      _source: "Natural Earth",
      countries: [{ capital: { lat: 52.37, lng: 4.89, name: "Amsterdam" }, iso3: "NLD" }],
    });
  });

  it("refuses an organisation location that is not a city id and a role", () => {
    expect.hasAssertions();
    const organizations = [
      {
        id: "un",
        locations: [["us-new-york", "headquarters", "note"]],
        website: "https://www.un.org",
      },
    ];
    expect(() => publicCopy("organizations.json", organizations)).toThrow(/city id, role/u);
  });

  it("publishes an organisation with no website", () => {
    expect.hasAssertions();
    const organizations = [{ id: "x", locations: [["gy-georgetown", "headquarters"]] }];
    expect(publicCopy("organizations.json", organizations)).toStrictEqual([
      { id: "x", locations: [["gy-georgetown", "headquarters"]] },
    ]);
  });

  it("refuses a file it does not know", () => {
    expect.hasAssertions();
    expect(() => publicCopy("review/notes.json", [])).toThrow(/not a known public file/u);
  });
});
