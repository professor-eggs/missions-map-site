import { spawn } from "node:child_process";
import { once } from "node:events";
import { rm } from "node:fs/promises";
import path from "node:path";

const DATABASE = "missions-map";
/** Where wrangler keeps the local D1 database. */
const LOCAL_STATE = ".wrangler/state/v3/d1";

/** Which database a command acts on. */
type Target = "--local" | "--remote";

/**
 * Runs wrangler with the terminal attached.
 * @param args The wrangler arguments.
 * @param root The repository root.
 * @returns The exit code.
 */
async function wrangler(args: readonly string[], root: string): Promise<number> {
  const child = spawn("npx", ["--no-install", "wrangler", ...args], {
    cwd: root,
    stdio: "inherit",
  });
  try {
    const closed: unknown[] = await once(child, "close");
    const [code] = closed;
    return typeof code === "number" ? code : 1;
  } catch {
    // The process could not start, for example because npx is missing.
    return 1;
  }
}

/**
 * Applies pending migrations.
 * @param target Local or remote.
 * @param root The repository root.
 * @returns The exit code.
 */
async function migrate(target: Target, root: string): Promise<number> {
  const code = await wrangler(["d1", "migrations", "apply", DATABASE, target], root);
  return code;
}

/**
 * Loads seed/seed.sql, which replaces all reference data and missions.
 * @param target Local or remote.
 * @param root The repository root.
 * @returns The exit code.
 */
async function seed(target: Target, root: string): Promise<number> {
  const code = await wrangler(["d1", "execute", DATABASE, target, "--file", "seed/seed.sql"], root);
  return code;
}

/**
 * The stored corrections, newest first (migrations/0005_corrections.sql). It lives here, not in
 * src/data, because the CLI runs on plain Node, which cannot load `@/` imports; the seed test runs
 * it against the real migrations, so a renamed column fails there.
 */
const LIST_CORRECTIONS = `SELECT id, received_at, status, topic, source_id, city_id, mission_type,
  name, evidence, message FROM corrections ORDER BY received_at DESC, id DESC`;

/**
 * Prints the corrections the site's form has stored, as JSON so a message's line breaks stay
 * inside its own string. They are private: this reads them for the maintainers only.
 * @param target Local or remote.
 * @param root The repository root.
 * @returns The exit code.
 */
async function listCorrections(target: Target, root: string): Promise<number> {
  const code = await wrangler(
    ["d1", "execute", DATABASE, target, "--json", "--command", LIST_CORRECTIONS],
    root,
  );
  return code;
}

/**
 * Deletes the local database, then migrates and seeds it again. Local only, by design.
 * @param root The repository root.
 * @returns The exit code.
 */
async function resetLocal(root: string): Promise<number> {
  await rm(path.join(root, LOCAL_STATE), { force: true, recursive: true });
  const migrated = await migrate("--local", root);
  if (migrated !== 0) {
    return migrated;
  }
  const seeded = await seed("--local", root);
  return seeded;
}

/**
 * `db migrate|seed|corrections --local|--remote`, or `db reset --local`.
 * @param action What to do.
 * @param target Local or remote.
 * @param root The repository root.
 * @returns The exit code, or "usage" when the arguments are not a known command.
 */
async function runDb(action: string, target: string, root: string): Promise<number | "usage"> {
  if (target !== "--local" && target !== "--remote") {
    return "usage";
  }
  let code: number | "usage" = "usage";
  if (action === "migrate") {
    code = await migrate(target, root);
  } else if (action === "seed") {
    code = await seed(target, root);
  } else if (action === "corrections") {
    code = await listCorrections(target, root);
  } else if (action === "reset" && target === "--local") {
    code = await resetLocal(root);
  }
  return code;
}

export { LIST_CORRECTIONS, runDb };
