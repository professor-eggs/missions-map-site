import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { PRIVATE_REPOSITORY_PATTERN } from "./private-repositories.ts";

const ROOT = path.join(import.meta.dirname, "..", "..");

/** Folders never published. */
const SKIPPED = /^(?:node_modules|\.git|dist|\.wrangler|coverage)(?:\/|$)/u;
/** The files that hold these patterns themselves: the link check, its list and its tests. */
const PATTERN_FILES =
  /^cli\/public-data\/(?:private-link\.ts|private-repositories\.ts|[\w-]+\.test\.ts)$/u;
const TEXT = /\.(?:md|ts|tsx|js|mjs|json|jsonc|ya?ml|css|html|sql|sh|txt|svg)$/u;
/** Links to private material: Google documents and forms, private artifacts, private repositories. */
const PRIVATE_LINK = new RegExp(
  String.raw`docs\.google\.com|drive\.google\.com|forms\.gle|googleusercontent\.com|claude\.ai\/artifact|github\.com\/` +
    PRIVATE_REPOSITORY_PATTERN,
  "iu",
);

/**
 * Every text file of this repository that is published, by its path from the root.
 * @returns The paths.
 */
async function publishedTextFiles(): Promise<string[]> {
  const names = await readdir(ROOT, { recursive: true });
  return names
    .map((name) => name.split(path.sep).join("/"))
    .filter(
      (name) =>
        TEXT.test(name) &&
        !SKIPPED.test(name) &&
        !PATTERN_FILES.test(name) &&
        name !== "package-lock.json",
    );
}

describe("the text of this public repository", () => {
  it("links to no private document, artifact or repository", async () => {
    expect.hasAssertions();
    const files = await publishedTextFiles();
    const texts = await Promise.all(
      files.map(async (name): Promise<[string, string]> => [
        name,
        await readFile(path.join(ROOT, name), "utf8"),
      ]),
    );
    const leaks = texts.filter(([, text]) => PRIVATE_LINK.test(text)).map(([name]) => name);
    expect(leaks).toStrictEqual([]);
  });
});
