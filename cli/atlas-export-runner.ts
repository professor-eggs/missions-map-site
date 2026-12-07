import path from "node:path";

import { runnerImport } from "vite";

import type { exportAtlas } from "./atlas-command.ts";

/** The atlas command's module, as the runner loads it. */
interface AtlasCommand {
  readonly exportAtlas: typeof exportAtlas;
}

/**
 * Runs the atlas export through Vite's module runner. The data layer it reuses imports with the
 * project's `@/` paths, which plain Node cannot resolve; the runner resolves them as the build does.
 * @param file Where to write the JSON.
 * @param root The repository root.
 * @returns The exit code.
 */
async function runAtlasExport(file: string, root: string): Promise<number> {
  const { module } = await runnerImport<AtlasCommand>(path.join(root, "cli", "atlas-command.ts"), {
    configFile: false,
    logLevel: "error",
    resolve: { tsconfigPaths: true },
    root,
  });
  const code = await module.exportAtlas(file, root);
  return code;
}

export { runAtlasExport };
