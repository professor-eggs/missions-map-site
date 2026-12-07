import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { PRIVATE_REPOSITORY_PATTERN } from "./private-repositories.ts";
import { publicCopy } from "./redact.ts";

const DATA = path.join(import.meta.dirname, "..", "..", "data");

/**
 * Every JSON file under data/, by its path under data/ ("missions/JAM.json").
 * @returns The parsed files.
 */
async function dataFiles(): Promise<ReadonlyMap<string, unknown>> {
  const names = await readdir(DATA, { recursive: true });
  const files = names
    .map((name) => name.split(path.sep).join("/"))
    .filter((name) => name.endsWith(".json"));
  const entries = await Promise.all(
    files.map(async (name): Promise<[string, unknown]> => {
      const contents = await readFile(path.join(DATA, name), "utf8");
      return [name, JSON.parse(contents)];
    }),
  );
  return new Map(entries);
}

/** Text that only private material contains. */
const PRIVATE_TEXT = new RegExp(
  String.raw`docs\.google|drive\.google|forms\.gle|googleusercontent|OPERATIONAL|sponsor|` +
    PRIVATE_REPOSITORY_PATTERN,
  "iu",
);

const SEED = path.join(import.meta.dirname, "..", "..", "seed", "seed.sql");

describe("the data in this repository", () => {
  it("is already the public copy: exporting it again changes nothing", async () => {
    expect.hasAssertions();
    const files = await dataFiles();
    const changed = [...files].filter(
      ([name, value]) => JSON.stringify(publicCopy(name, value)) !== JSON.stringify(value),
    );
    expect(changed.map(([name]) => name)).toStrictEqual([]);
  });

  it("holds no private link, note or Google listing text", async () => {
    expect.hasAssertions();
    const files = await dataFiles();
    const text = JSON.stringify([...files.values()]);
    expect(text).not.toMatch(PRIVATE_TEXT);
    expect(text).not.toMatch(/"notes?":/u);
  });

  it("has only place-id Maps links among its Google links", async () => {
    expect.hasAssertions();
    const files = await dataFiles();
    const text = JSON.stringify([...files.values()]);
    const links = [...text.matchAll(/https?:\/\/[^"]*google\.[^"]*/giu)].map(([link]) => link);
    const pinned =
      /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=(?<id>[\w-]+)&query_place_id=\k<id>$/u;
    expect(links.filter((link) => !pinned.test(link))).toStrictEqual([]);
  });

  it("holds no private link or sponsor text in the generated seed either", async () => {
    expect.hasAssertions();
    const seed = await readFile(SEED, "utf8");
    expect(seed).not.toMatch(PRIVATE_TEXT);
  });
});
