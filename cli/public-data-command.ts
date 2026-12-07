import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { complain, say } from "./output.ts";
import { droppedFields } from "./public-data/dropped-fields.ts";
import {
  SOURCE_STATES_FILE,
  expectedPublicFiles,
  isPublicFileName,
  publicCopy,
} from "./public-data/redact.ts";

/** This repository's formatter, so the export's output is final without a separate step. */
const FORMATTER = path.join(import.meta.dirname, "..", "node_modules", ".bin", "oxfmt");
const FORMAT_CONFIG = path.join(import.meta.dirname, "..", ".oxfmtrc.json");

/** One data file's public copy, with what was left out of it besides notes. */
interface PublicFile {
  readonly copy: unknown;
  readonly droppedFields: readonly string[];
  readonly leftOut: number;
  readonly name: string;
}

/**
 * Every JSON file under a data/ directory, by its path under data/ with forward slashes.
 * @param data The data/ directory.
 * @returns The file names.
 */
async function jsonFiles(data: string): Promise<string[]> {
  const names = await readdir(data, { recursive: true });
  return names
    .map((name) => name.split(path.sep).join("/"))
    .filter((name) => name.endsWith(".json"));
}

/**
 * Parses a data file, naming it when it is not valid JSON.
 * @param text The file's contents.
 * @param name The file's path under data/.
 * @returns The parsed value.
 */
function parseJson(text: string, name: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`data/${name} is not valid JSON: ${String(error)}`, { cause: error });
  }
}

/**
 * Reads and redacts one JSON file of the data repository.
 * @param data The data repository's data/ directory.
 * @param name The file's path under data/.
 * @returns Its public copy.
 */
async function publicFile(data: string, name: string): Promise<PublicFile> {
  const value = parseJson(await readFile(path.join(data, name), "utf8"), name);
  const copy = publicCopy(name, value);
  const leftOut = Array.isArray(value) && Array.isArray(copy) ? value.length - copy.length : 0;
  return { copy, droppedFields: droppedFields(value, copy), leftOut, name };
}

/**
 * Reads and redacts every JSON file of the data repository. Fails, before anything is written,
 * if any file cannot be published, naming every such file.
 * @param data The data repository's data/ directory.
 * @returns The public copies.
 */
async function publicFiles(data: string): Promise<PublicFile[]> {
  const files = await jsonFiles(data);
  const results = await Promise.allSettled(
    files.map(async (name) => {
      const file = await publicFile(data, name);
      return file;
    }),
  );
  const problems = results
    .filter((result) => result.status === "rejected")
    .map((result) => String(result.reason));
  if (problems.length > 0) {
    throw new Error(problems.join("\n"));
  }
  return results.filter((result) => result.status === "fulfilled").map((result) => result.value);
}

/**
 * Whether a path exists.
 * @param file The path.
 * @returns True when it exists.
 */
async function exists(file: string): Promise<boolean> {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

/**
 * The public files every data checkout has that this source lacks: the fixed files and one
 * missions file per source state.
 * @param data The source's data/ directory.
 * @returns The missing files, by their path under data/.
 */
async function missingFiles(data: string): Promise<string[]> {
  const statesFile = path.join(data, SOURCE_STATES_FILE);
  const states = (await exists(statesFile))
    ? parseJson(await readFile(statesFile, "utf8"), SOURCE_STATES_FILE)
    : [];
  const expected = expectedPublicFiles(states);
  const present = await Promise.all(
    expected.map(async (name) => {
      const found = await exists(path.join(data, name));
      return found;
    }),
  );
  return expected.filter((_name, index) => present[index] !== true);
}

/**
 * Lays out the written files with this repository's formatter.
 * @param target This repository's root.
 * @param names The written files, by their path under data/.
 */
async function format(target: string, names: readonly string[]): Promise<void> {
  const files = names.map((name) => path.join("data", name));
  const formatter = spawn(FORMATTER, ["--config", FORMAT_CONFIG, ...files], {
    cwd: target,
    stdio: ["ignore", "ignore", "inherit"],
  });
  const closed: readonly unknown[] = await once(formatter, "close");
  const code = closed.at(0);
  if (code !== 0) {
    throw new Error(`The formatter failed on the exported files (exit ${String(code)}).`);
  }
}

/**
 * Writes the public copies into this repository's data/, then deletes the JSON files the data
 * repository no longer has.
 * @param target This repository's root.
 * @param copies The public copies.
 * @returns The deleted files.
 */
async function replaceData(target: string, copies: readonly PublicFile[]): Promise<string[]> {
  const wanted = new Set(copies.map(({ name }) => name));
  await mkdir(path.join(target, "data"), { recursive: true });
  const present = await jsonFiles(path.join(target, "data"));
  // Only files the export publishes; a JSON file kept in this repository is never deleted.
  const stale = present.filter((name) => !wanted.has(name) && isPublicFileName(name));
  await Promise.all(
    copies.map(async ({ copy, name }) => {
      const destination = path.join(target, "data", name);
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, `${JSON.stringify(copy)}\n`);
    }),
  );
  await format(
    target,
    copies.map(({ name }) => name),
  );
  // Deleted only once every copy is written.
  await Promise.all(
    stale.map(async (name) => {
      await rm(path.join(target, "data", name));
    }),
  );
  return stale;
}

/**
 * Prints what the export did.
 * @param source The data repository checkout.
 * @param copies The files copied.
 * @param stale The files deleted.
 */
function report(source: string, copies: readonly PublicFile[], stale: readonly string[]): void {
  say(`Copied the public part of ${String(copies.length)} data files from ${source}.`);
  for (const { leftOut, name } of copies.filter((file) => file.leftOut > 0)) {
    say(`Left out ${String(leftOut)} entries of ${name} that have no public source.`);
  }
  for (const { droppedFields: fields, name } of copies.filter(
    (file) => file.droppedFields.length > 0,
  )) {
    say(`Left out fields of ${name} that redact.ts does not list: ${fields.join(", ")}.`);
  }
  if (stale.length > 0) {
    say(`Deleted files the data repository no longer has: ${stale.join(", ")}.`);
  }
  say("Next: npm run seed:build.");
}

/**
 * Why a folder cannot be exported from: it is the target, it is not a data checkout, or it is a
 * partial one.
 * @param source The folder to export from.
 * @param target This repository's root.
 * @returns The complaint, or "" when the source is a full data checkout.
 */
async function sourceProblem(source: string, target: string): Promise<string> {
  const data = path.join(source, "data");
  if (
    path.resolve(source) === path.resolve(target) ||
    !(await exists(path.join(data, "missions")))
  ) {
    return `${source} is not a checkout of the data repository (no data/missions/).`;
  }
  const missing = await missingFiles(data).catch((error: unknown) => [String(error)]);
  return missing.length > 0
    ? `Nothing written. ${source} is a partial data checkout; missing: ${missing.join(", ")}.`
    : "";
}

/**
 * Copies the public part of every JSON file under the private data repository's data/ into this
 * repository's data/, and deletes JSON files here that the data repository no longer has. Its
 * text files (the original scan, the open questions) stay private; data/LICENSE.md and
 * data/flags/SOURCE.md are kept in this repository. Stops, writing nothing, if the source is not
 * a full data checkout (one of the files every checkout has is missing) or any file cannot be published (an unknown file, or a mission with no public
 * source). A failed write (a full disk, say) or a failed formatter can leave data/ partly updated; `git checkout data/`
 * restores it. Rejected claims keep the latest check date of all
 * their evidence, private sources included.
 * Afterwards: npm run seed:build.
 * @param source A checkout of professor-eggs/missions-map-data.
 * @param target This repository's root.
 * @returns The exit code.
 */
async function runPublicExport(source: string, target: string): Promise<number> {
  const data = path.join(source, "data");
  const problem = await sourceProblem(source, target);
  if (problem !== "") {
    complain(problem);
    return 1;
  }
  const copies = await publicFiles(data).catch(String);
  if (typeof copies === "string") {
    complain(`Nothing written. ${copies}`);
    return 1;
  }
  const stale = await replaceData(target, copies).catch(String);
  if (typeof stale === "string") {
    complain(
      `The export stopped part way: ${stale}. data/ may hold unformatted copies and stale files; fix the cause and run the export again, or restore data/ with git checkout data/.`,
    );
    return 1;
  }
  report(source, copies, stale);
  return 0;
}

export { runPublicExport };
