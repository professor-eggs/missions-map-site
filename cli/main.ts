#!/usr/bin/env node
/*
 * The project CLI. Every operational job (seed building, migrations) runs through here.
 *
 *   node cli/main.ts seed build                    write seed/seed.sql from data/
 *   node cli/main.ts seed check                    fail if seed/seed.sql is out of date
 *   node cli/main.ts db migrate --local|--remote   apply pending migrations
 *   node cli/main.ts db seed --local|--remote      load seed/seed.sql
 *   node cli/main.ts db corrections --local|--remote   list the corrections the form stored
 *   node cli/main.ts db reset --local              delete, migrate and seed the local database
 *   node cli/main.ts atlas export <file>           write the public atlas seed/seed.sql produces
 *   node cli/main.ts data export <data-checkout>   copy the public part of the private data repository into data/
 */
import path from "node:path";
import { argv } from "node:process";

import { runAtlasExport } from "./atlas-export-runner.ts";
import { runDb } from "./db.ts";
import { complain } from "./output.ts";
import { runPublicExport } from "./public-data-command.ts";
import { runSeed } from "./seed-command.ts";

const ROOT = path.join(import.meta.dirname, "..");
const USAGE =
  "Usage: node cli/main.ts seed build|check | db migrate|seed|corrections --local|--remote | db reset --local | atlas export <file> | data export <data-checkout>";

/**
 * Runs an export command.
 * @param group "atlas" (write the public atlas to a file) or "data" (copy the public data from a data repository checkout).
 * @param target The resolved file or checkout path.
 * @returns The exit code, or "usage" for an unknown group.
 */
function runExport(group: string, target: string): Promise<number | "usage"> | "usage" {
  if (group === "atlas") {
    return runAtlasExport(target, ROOT);
  }
  if (group === "data") {
    return runPublicExport(target, ROOT);
  }
  return "usage";
}

/**
 * Runs one command.
 * @param group "seed", "db", "atlas" or "data".
 * @param action The command within the group.
 * @param target For db commands, --local or --remote; for atlas export, the file to write; for data export, the data repository checkout.
 * @returns The exit code, or "usage" when the arguments are not a known command.
 */
async function dispatch(group: string, action: string, target: string): Promise<number | "usage"> {
  const exportTo = action === "export" && target !== "" ? path.resolve(target) : "";
  let code: number | "usage" = "usage";
  if (group === "seed" && (action === "build" || action === "check")) {
    code = await runSeed(action, ROOT);
  } else if (group === "db") {
    code = await runDb(action, target, ROOT);
  } else if (exportTo !== "") {
    code = await runExport(group, exportTo);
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
