import { describe, expect, it } from "vitest";

import { publishForTest, TEST_ATLAS } from "@/domain/test-atlas.fixture.ts";

import { fetchAtlas } from "./fetch-atlas.ts";
import { parsePublishedAtlas } from "./parse-published-atlas.ts";

/** What the Worker publishes for the fixture. */
const PUBLISHED = publishForTest(TEST_ATLAS);
/** The same, as the browser receives it: the JSON text the Worker sends, parsed again. */
const SENT: unknown = await Response.json(PUBLISHED).json();
const SERVER_ERROR = 500;

/**
 * A stand-in fetch that always answers with one response.
 * @param response The response.
 * @returns The fetch function.
 */
function answering(response: Response): typeof fetch {
  return async () => {
    const answer = await Promise.resolve(response);
    return answer;
  };
}

/**
 * The problems a parse reported, or none when it succeeded.
 * @param body What the server sent.
 * @returns The problems.
 */
function problemsOf(body: unknown): readonly string[] {
  const received = parsePublishedAtlas(body);
  return received.ok ? [] : received.problems;
}

describe("parsePublishedAtlas", () => {
  it("reads back exactly what the Worker publishes", () => {
    expect.hasAssertions();
    expect(parsePublishedAtlas(SENT)).toStrictEqual({ atlas: PUBLISHED, ok: true });
  });

  it("names every missing list and field", () => {
    expect.hasAssertions();
    const problems = problemsOf({ cities: [{ id: "gb-london" }] });
    for (const expected of [
      "atlas: updatedOn is missing",
      "cities[0]: name is missing",
      "cities[0]: lat is not a number",
      "atlas: missions is not a list",
      "atlas: regions is not a list",
      "atlas: sources is not a list",
    ]) {
      expect(problems).toContain(expected);
    }
  });

  it("refuses a body that is not an object", () => {
    expect.hasAssertions();
    expect(problemsOf("nothing")).toContain("atlas: cities is not a list");
  });
});

describe("parsePublishedAtlas on values the domain would refuse", () => {
  it("refuses an unknown mission type", () => {
    expect.hasAssertions();
    const missions = [{ status: "active", type: "palace" }];
    expect(problemsOf({ ...PUBLISHED, missions })).toStrictEqual([
      "missions[0]: unknown type palace or status active",
    ]);
  });

  it("runs the domain's validation again", () => {
    expect.hasAssertions();
    const sources = PUBLISHED.sources.filter(({ id }) => id !== "JAM");
    expect(problemsOf({ ...PUBLISHED, sources })).toContain("Mission names an unknown source: JAM");
  });

  it("reports a capital with a bad coordinate", () => {
    expect.hasAssertions();
    const others = PUBLISHED.sources.filter(({ id }) => id !== "JAM");
    const jamaica = { capital: { lat: "north", lng: 0, name: "Kingston" }, id: "JAM" };
    const sources = [...others, { ...jamaica, kind: "state", name: "Jamaica", order: 2 }];
    expect(problemsOf({ ...PUBLISHED, sources })).toContain(
      "sources[2].capital: lat is not a number",
    );
  });
});

describe("fetchAtlas", () => {
  it("returns the checked atlas", async () => {
    expect.hasAssertions();
    const atlas = await fetchAtlas(answering(Response.json(SENT)));
    expect(atlas).toStrictEqual(PUBLISHED);
  });

  it("fails loudly on an error status", async () => {
    expect.hasAssertions();
    const failed = Response.json({ error: "Data unavailable" }, { status: SERVER_ERROR });
    await expect(fetchAtlas(answering(failed))).rejects.toThrow("status 500");
  });

  it("fails loudly on a body that is not JSON", async () => {
    expect.hasAssertions();
    const page = answering(new Response("<html></html>"));
    await expect(fetchAtlas(page)).rejects.toThrow("not JSON");
  });

  it("fails loudly on a body that does not validate", async () => {
    expect.hasAssertions();
    const empty = answering(Response.json({}));
    await expect(fetchAtlas(empty)).rejects.toThrow("did not validate");
  });
});
