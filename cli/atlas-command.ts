import { writeFile } from "node:fs/promises";

import { loadPublicAtlas } from "@/data/load-public-atlas.ts";

import { complain, say } from "./output.ts";
import { seededDatabase } from "./seeded-database.ts";

/**
 * Writes the public atlas that seed/seed.sql produces, through the same data-layer function the
 * Worker's /api/atlas uses, as the JSON the Worker would send. The static preview serves it.
 * @param file Where to write the JSON.
 * @param root The repository root.
 * @returns The exit code.
 */
async function exportAtlas(file: string, root: string): Promise<number> {
  const loaded = await loadPublicAtlas(await seededDatabase(root));
  if (!loaded.ok) {
    complain(`The seed's atlas did not validate:\n${loaded.problems.join("\n")}`);
    return 1;
  }
  await writeFile(file, JSON.stringify(loaded.atlas));
  say(`Wrote the atlas (${String(loaded.atlas.missions.length)} missions) to ${file}.`);
  return 0;
}

export { exportAtlas };
