import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import type { SqlSource } from "@/data/sql-source.ts";

/**
 * An in-memory SQLite database built from the real migrations and seed/seed.sql, shaped like D1,
 * so the data layer's queries run against the schema D1 runs.
 * @param root The repository root.
 * @returns The database.
 */
async function seededDatabase(root: string): Promise<SqlSource> {
  const migrationsDir = path.join(root, "migrations");
  const migrations = await readdir(migrationsDir);
  const files = [
    ...migrations.toSorted().map((file) => path.join(migrationsDir, file)),
    path.join(root, "seed", "seed.sql"),
  ];
  const scripts = await Promise.all(
    files.map(async (file) => {
      const script = await readFile(file, "utf8");
      return script;
    }),
  );
  const db = new DatabaseSync(":memory:");
  for (const script of scripts) {
    db.exec(script);
  }
  return {
    prepare: (sql) => ({
      all: async () => ({ results: await Promise.resolve(db.prepare(sql).all()) }),
    }),
  };
}

export { seededDatabase };
