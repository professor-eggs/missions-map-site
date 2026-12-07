import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = path.join(import.meta.dirname, "..");
const FLAGS = path.join(ROOT, "public", "flags");
const SOURCE = path.join(ROOT, "data", "flags", "SOURCE.md");
const STATES = path.join(ROOT, "data", "source-states.json");
/** A row of the Files table: the source id, its file, its Commons file, …, the SHA-256 last. */
const ROW =
  /^\| (?<id>[A-Z]{3}) +\| `(?<file>[^`]+)` +\| \[(?<commons>[^\]]+)\].*\| `(?<sha256>[0-9a-f]{64})` \|$/gmu;
const TITLE = /<title>(?<title>[^<]*)<\/title>/u;

/** One row of the Files table. */
interface FlagRow {
  readonly id: string;
  readonly file: string;
  readonly commons: string;
  readonly sha256: string;
}

/**
 * The rows of the Files table in SOURCE.md.
 * @returns The rows.
 */
async function flagRows(): Promise<readonly FlagRow[]> {
  const text = await readFile(SOURCE, "utf8");
  return [...text.matchAll(ROW)].map((match) => {
    const { id = "", file = "", commons = "", sha256 = "" } = match.groups ?? {};
    return { commons, file, id, sha256 };
  });
}

/**
 * The SHA-256 recorded for each flag in SOURCE.md.
 * @returns The hashes, by source id.
 */
async function recordedHashes(): Promise<ReadonlyMap<string, string>> {
  const rows = await flagRows();
  return new Map(rows.map((row) => [row.id, row.sha256]));
}

/**
 * The SHA-256 of each file in public/flags.
 * @returns The hashes, by the file's name without ".svg".
 */
async function fileHashes(): Promise<ReadonlyMap<string, string>> {
  const files = await readdir(FLAGS);
  const entries = await Promise.all(
    files.map(async (file): Promise<readonly [string, string]> => {
      const bytes = await readFile(path.join(FLAGS, file));
      return [path.basename(file, ".svg"), createHash("sha256").update(bytes).digest("hex")];
    }),
  );
  return new Map(entries);
}

/**
 * The states' names from the data, which each need a flag (the OECS shows a badge instead).
 * @returns The names, by source id.
 */
async function stateNames(): Promise<ReadonlyMap<string, string>> {
  const text = await readFile(STATES, "utf8");
  const states: unknown = JSON.parse(text);
  const entries = Array.isArray(states)
    ? states.map((state: unknown): readonly [string, string] =>
        typeof state === "object" && state !== null && "id" in state && "name" in state
          ? [String(state.id), String(state.name)]
          : ["", ""],
      )
    : [];
  return new Map(entries.filter(([id]) => id !== "OECS"));
}

/**
 * What each flag claims to show, lower-cased: its Commons file name and, when the file has
 * one, its own title.
 * @returns One [source id, claim] pair per claim.
 */
async function flagClaims(): Promise<readonly (readonly [string, string])[]> {
  const rows = await flagRows();
  const entries = await Promise.all(
    rows.map(async (row): Promise<readonly [string, readonly string[]]> => {
      const svg = await readFile(path.join(FLAGS, row.file), "utf8");
      const title = TITLE.exec(svg)?.groups?.["title"];
      const claims = [row.commons, ...(typeof title === "string" ? [title] : [])];
      return [row.id, claims.map((claim) => claim.toLocaleLowerCase("en"))];
    }),
  );
  return entries.flatMap(([id, texts]) =>
    texts.map((text): readonly [string, string] => [id, text]),
  );
}

/**
 * A state's name as flag files write it: lower-case, without a leading "The".
 * @param states The names, by source id.
 * @param id The source id.
 * @returns The name, or a marker no file contains when the id is unknown.
 */
function plainName(states: ReadonlyMap<string, string>, id: string): string {
  return (states.get(id) ?? "(unknown state)").toLocaleLowerCase("en").replace(/^the /u, "");
}

describe("flag files", () => {
  it("match the SHA-256 recorded for them, byte for byte", async () => {
    expect.hasAssertions();
    const [recorded, files] = await Promise.all([recordedHashes(), fileHashes()]);
    expect(files).toStrictEqual(recorded);
  });

  it("cover every state", async () => {
    expect.hasAssertions();
    const [recorded, states] = await Promise.all([recordedHashes(), stateNames()]);
    expect([...recorded.keys()].toSorted()).toStrictEqual([...states.keys()].toSorted());
  });

  it("are filed under their own code and show the country they are filed under", async () => {
    expect.hasAssertions();
    const [rows, states, claims] = await Promise.all([flagRows(), stateNames(), flagClaims()]);
    for (const row of rows) {
      expect(row.file).toBe(`${row.id}.svg`);
    }
    for (const [id, claim] of claims) {
      expect(claim).toContain(plainName(states, id));
    }
  });
});
