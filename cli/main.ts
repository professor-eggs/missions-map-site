#!/usr/bin/env node
/*
 * The project CLI. Every operational job (seed building, migrations) runs through here.
 *
 *   node cli/main.ts seed build                    write seed/seed.sql from data/
 *   node cli/main.ts seed check                    fail if seed/seed.sql is out of date
 *   node cli/main.ts db migrate --local|--remote   apply pending migrations
 *   node cli/main.ts db seed --local|--remote      load seed/seed.sql
 *   node cli/main.ts db reset --local              delete, migrate and seed the local database
 *   node cli/main.ts atlas export <file>           write the public atlas seed/seed.sql produces
 */
import path from "node:path";
import { argv } from "node:process";

import { runAtlasExport } from "./atlas-export-runner.ts";
import { runDb } from "./db.ts";
import { complain } from "./output.ts";
import { runSeed } from "./seed-command.ts";

const ROOT = path.join(import.meta.dirname, "..");
const USAGE =
  "Usage: node cli/main.ts seed build|check | db migrate|seed --local|--remote | db reset --local | atlas export <file>";

/**
 * Runs one command.
 * @param group "seed", "db" or "atlas".
 * @param action The command within the group.
 * @param target For db commands, --local or --remote; for atlas export, the file to write.
 * @returns The exit code, or "usage" when the arguments are not a known command.
 */
async function dispatch(group: string, action: string, target: string): Promise<number | "usage"> {
  let code: number | "usage" = "usage";
  if (group === "seed" && (action === "build" || action === "check")) {
    code = await runSeed(action, ROOT);
  } else if (group === "atlas" && action === "export" && target !== "") {
    code = await runAtlasExport(path.resolve(target), ROOT);
  } else if (group === "db") {
    code = await runDb(action, target, ROOT);
  }
  return code;
}

/** Argv starts with the node binary and the script path. */
const FIRST_ARGUMENT = 2;
const [group = "", action = "", target = ""] = argv.slice(FIRST_ARGUMENT);
const code = await dispatch(group, action, target);
if (code === "usage") {
  complain(USAGE);
}
process.exitCode = code === "usage" ? 1 : code;
