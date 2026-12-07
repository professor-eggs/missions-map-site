import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { complain, say } from "./output.ts";
import { buildSeed } from "./seed/build.ts";
import type { Seed } from "./seed/types.ts";

const SEED_FILE = "seed/seed.sql";

/**
 * Reads every JSON file under data/, keyed by its path from the repository root.
 * @param root The repository root.
 * @returns Parsed contents by path, such as "data/missions/JAM.json".
 */
async function loadData(root: string): Promise<ReadonlyMap<string, unknown>> {
  const names = await readdir(path.join(root, "data"), { recursive: true });
  const files = names
    .filter((name) => name.endsWith(".json"))
    .map((name) => path.posix.join("data", name.split(path.sep).join("/")));
  const parsed = await Promise.all(
    files.map(async (file): Promise<[string, unknown]> => {
      const contents = await readFile(path.join(root, file), "utf8");
      try {
        return [file, JSON.parse(contents)];
      } catch (error) {
        throw new Error(`${file} is not valid JSON`, { cause: error });
      }
    }),
  );
  return new Map(parsed);
}

/**
 * Builds the seed from the data files under a repository root.
 * @param root The repository root.
 * @returns The seed.
 */
async function seedFrom(root: string): Promise<Seed> {
  const data = await loadData(root);
  return buildSeed((file: string): unknown => data.get(file));
}

/**
 * Reads the committed seed file, or "" if there is none yet.
 * @param file The seed file.
 * @returns Its contents.
 */
async function readCommitted(file: string): Promise<string> {
  try {
    return await readFile(file, "utf8");
  } catch {
    return "";
  }
}

/**
 * Formats the summary line printed after a build.
 * @param counts Rows per table.
 * @returns The line.
 */
function summary(counts: Seed["counts"]): string {
  const parts = Object.entries(counts).map(([table, count]) => `${String(count)} ${table}`);
  return `Wrote ${SEED_FILE}: ${parts.join(", ")}.`;
}

/**
 * `seed build` writes seed/seed.sql; `seed check` fails if it is out of date.
 * @param mode "build" or "check".
 * @param root The repository root.
 * @returns The process exit code.
 */
async function runSeed(mode: "build" | "check", root: string): Promise<number> {
  const seed = await seedFrom(root);
  if (seed.problems.length > 0) {
    complain(seed.problems.map((problem) => `error: ${problem}`).join("\n"));
    return 1;
  }
  const file = path.join(root, SEED_FILE);
  if (mode === "build") {
    await writeFile(file, seed.sql);
    say(summary(seed.counts));
    return 0;
  }
  if ((await readCommitted(file)) !== seed.sql) {
    complain(`${SEED_FILE} is out of date. Run: npm run seed:build`);
    return 1;
  }
  say(`${SEED_FILE} is up to date.`);
  return 0;
}

export { runSeed, seedFrom };
