import { readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { seedFrom } from "./seed-command.ts";
import { buildSeed } from "./seed/build.ts";

const ROOT = path.join(import.meta.dirname, "..");

/** The smallest data set that builds: one region, one country, one source with one mission. */
const FIXTURE: ReadonlyMap<string, unknown> = new Map<string, unknown>([
  ["data/regions.json", [{ id: "caribbean", name: "Caribbean" }]],
  [
    "data/countries.json",
    {
      countries: [
        {
          capital: { lat: 18, lng: -76.8, name: "Kingston" },
          iso2: "JM",
          iso3: "JAM",
          name: "Jamaica",
          official_name: "Jamaica",
          region: "caribbean",
          un_member: true,
        },
      ],
    },
  ],
  ["data/extra-cities.json", []],
  ["data/organizations.json", []],
  ["data/source-states.json", [{ id: "JAM", name: "Jamaica", short_name: "Jamaica" }]],
  [
    "data/missions/JAM.json",
    {
      missions: [
        {
          city_id: "jm-kingston",
          confidence: "confirmed",
          mission_type: "embassy",
          status: "active",
        },
      ],
      source_id: "JAM",
    },
  ],
  ["data/rejected-claims.json", []],
]);

/**
 * Builds a seed from the fixture with one file replaced.
 * @param file The file to replace.
 * @param contents Its new contents.
 * @returns The problems the build reported.
 */
function problemsWith(file: string, contents: unknown): readonly string[] {
  const data = new Map([...FIXTURE, [file, contents]]);
  return buildSeed((name: string): unknown => data.get(name)).problems;
}

describe("buildSeed output", () => {
  it("reproduces the committed seed/seed.sql from data/", async () => {
    expect.hasAssertions();
    const seed = await seedFrom(ROOT);
    const committed = await readFile(path.join(ROOT, "seed/seed.sql"), "utf8");
    expect(seed.problems).toStrictEqual([]);
    expect(seed.sql).toBe(committed);
  });
});

describe("buildSeed checks", () => {
  it("builds the fixture without problems", () => {
    expect.hasAssertions();
    const seed = buildSeed((name: string): unknown => FIXTURE.get(name));
    expect(seed.problems).toStrictEqual([]);
    expect(seed.sql).toContain("('jm-kingston', 'JAM', 'Kingston', 18, -76.8, 1, NULL, NULL)");
  });

  it("reports a mission in an unknown city", () => {
    expect.hasAssertions();
    const missions = {
      missions: [
        {
          city_id: "jm-montego-bay",
          confidence: "confirmed",
          mission_type: "embassy",
          status: "active",
        },
      ],
      source_id: "JAM",
    };
    expect(problemsWith("data/missions/JAM.json", missions)).toContain(
      "data/missions/JAM.json jm-montego-bay: unknown city",
    );
  });

  it("reports values outside the allowed sets", () => {
    expect.hasAssertions();
    const missions = {
      missions: [
        { city_id: "jm-kingston", confidence: "sure", mission_type: "embassy", status: "open" },
      ],
      source_id: "JAM",
    };
    expect(problemsWith("data/missions/JAM.json", missions)).toStrictEqual([
      "data/missions/JAM.json: jm-kingston embassy: bad status open",
      "data/missions/JAM.json: jm-kingston embassy: bad confidence sure",
    ]);
  });

  it("reports a missing data file instead of crashing", () => {
    expect.hasAssertions();
    const data = new Map([...FIXTURE].filter(([name]) => name !== "data/missions/JAM.json"));
    const { problems } = buildSeed((name: string): unknown => data.get(name));
    expect(problems).toContain("data/missions/JAM.json: expected an object");
  });

  it("escapes quotes in text", () => {
    expect.hasAssertions();
    const sources = [{ id: "JAM", name: "Jamaica's", short_name: "Jamaica" }];
    const data = new Map([...FIXTURE, ["data/source-states.json", sources]]);
    expect(buildSeed((name: string): unknown => data.get(name)).sql).toContain("'Jamaica''s'");
  });
});

/**
 * Builds the fixture with one piece of evidence on its only mission.
 * @param url The evidence URL.
 * @returns The problems the build reported.
 */
function problemsWithEvidenceUrl(url: string): readonly string[] {
  const evidence = { checked_at: "2026-11-30", kind: "news", url };
  const mission = {
    city_id: "jm-kingston",
    confidence: "confirmed",
    evidence: [evidence],
    mission_type: "embassy",
    status: "active",
  };
  return problemsWith("data/missions/JAM.json", { missions: [mission], source_id: "JAM" });
}

/**
 * Tells whether any problem mentions a phrase.
 * @param problems The reported problems.
 * @param phrase The phrase to look for.
 * @returns Whether one of them contains it.
 */
function mentions(problems: readonly string[], phrase: string): boolean {
  return problems.some((problem) => problem.includes(phrase));
}

describe("buildSeed field checks", () => {
  it("accepts evidence with an https url", () => {
    expect.hasAssertions();
    expect(problemsWithEvidenceUrl("https://mfa.gov.jm/missions")).toStrictEqual([]);
  });

  it("rejects evidence with an empty url", () => {
    expect.hasAssertions();
    expect(mentions(problemsWithEvidenceUrl(""), "evidence needs an http(s) url")).toBe(true);
  });

  it("rejects evidence with a url that is not http(s)", () => {
    expect.hasAssertions();
    expect(mentions(problemsWithEvidenceUrl("mfa.gov.jm"), "evidence needs an http(s) url")).toBe(
      true,
    );
  });

  it("rejects a un_member that is not a boolean", () => {
    expect.hasAssertions();
    const countries = FIXTURE.get("data/countries.json");
    const text = JSON.stringify(countries).replace('"un_member":true', '"un_member":1');
    const problems = problemsWith("data/countries.json", JSON.parse(text));
    expect(mentions(problems, "un_member must be true or false")).toBe(true);
  });

  it("rejects an organisation location without a known role", () => {
    expect.hasAssertions();
    const organizations = [{ acronym: "X", id: "x", locations: [["jm-kingston"]], name: "X" }];
    const problems = problemsWith("data/organizations.json", organizations);
    expect(mentions(problems, "organisation x: bad role undefined")).toBe(true);
  });
});

describe("buildSeed reference checks", () => {
  it("rejects an empty verified_at", () => {
    expect.hasAssertions();
    const mission = {
      city_id: "jm-kingston",
      confidence: "confirmed",
      mission_type: "embassy",
      status: "active",
      verified_at: "",
    };
    const problems = problemsWith("data/missions/JAM.json", {
      missions: [mission],
      source_id: "JAM",
    });
    expect(mentions(problems, "bad verified_at")).toBe(true);
  });

  it("rejects coordinates outside WGS84 ranges", () => {
    expect.hasAssertions();
    const city = { country_iso3: "JAM", lat: 118.4, lng: -77.9, name: "Montego Bay" };
    const problems = problemsWith("data/extra-cities.json", [city]);
    expect(mentions(problems, "coordinates out of range")).toBe(true);
  });
});

describe("buildSeed row label checks", () => {
  it("labels a city only with a known organisation", () => {
    expect.hasAssertions();
    const city = {
      country_iso3: "JAM",
      label_organization: "xx",
      lat: 18.4,
      lng: -77.9,
      name: "Montego Bay",
    };
    const problems = problemsWith("data/extra-cities.json", [city]);
    expect(mentions(problems, "city jm-montego-bay: unknown label_organization xx")).toBe(true);
  });

  it("labels a city only with an organisation located there", () => {
    expect.hasAssertions();
    const city = {
      country_iso3: "JAM",
      label_organization: "un",
      lat: 18.4,
      lng: -77.9,
      name: "Montego Bay",
    };
    const organizations = [
      { acronym: "UN", id: "un", locations: [["jm-kingston", "office"]], name: "United Nations" },
    ];
    const data = new Map([
      ...FIXTURE,
      ["data/extra-cities.json", [city]],
      ["data/organizations.json", organizations],
    ]);
    const { problems } = buildSeed((name: string): unknown => data.get(name));
    expect(problems).toStrictEqual([
      "city jm-montego-bay: label_organization un has no location there",
    ]);
  });

  it("rejects a source with an unknown kind or organisation", () => {
    expect.hasAssertions();
    const sources = [
      { id: "JAM", name: "Jamaica", short_name: "Jamaica" },
      { id: "X", kind: "organisation", name: "X", organization_id: "none", short_name: "X" },
    ];
    const problems = problemsWith("data/source-states.json", sources);
    expect(mentions(problems, "source X: bad kind organisation")).toBe(true);
    expect(mentions(problems, "source X: an organization needs a known organization_id")).toBe(
      true,
    );
  });
});

/**
 * Builds the fixture with one rejected claim checked on a given date.
 * @param checkedAt The claim's own check date.
 * @returns The seed SQL.
 */
function seedWithClaimCheckedOn(checkedAt: string): string {
  const claim = {
    checked_at: checkedAt,
    city_name: "Montego Bay",
    country_iso3: "JAM",
    evidence: [{ checked_at: "2026-12-05", kind: "news", url: "https://example.org/a" }],
    origin: "verification",
    reason: "honorary",
    source_id: "JAM",
  };
  const data = new Map([...FIXTURE, ["data/rejected-claims.json", [claim]]]);
  return buildSeed((name: string): unknown => data.get(name)).sql;
}

describe("buildSeed claim dates", () => {
  it("dates a claim by its evidence when that is later than its own date", () => {
    expect.hasAssertions();
    expect(seedWithClaimCheckedOn("2026-11-30")).toContain("'2026-12-05'");
    expect(seedWithClaimCheckedOn("2026-11-30")).not.toContain("'2026-11-30'");
  });

  it("dates a claim by its own date when that is later than its evidence", () => {
    expect.hasAssertions();
    expect(seedWithClaimCheckedOn("2026-12-06")).toContain("'2026-12-06'");
  });
});
