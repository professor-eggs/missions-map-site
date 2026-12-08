import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { describe, expect, it } from "vitest";

import { saveCorrection } from "@/data/correction-store.ts";

import { LIST_CORRECTIONS } from "./db.ts";

const ROOT = path.join(import.meta.dirname, "..");

/**
 * Reads the real migrations, in order, and seed/seed.sql.
 * @returns The migrations' text and the seed's text.
 */
async function schemaAndSeed(): Promise<{ migrations: string[]; seed: string }> {
  const dir = path.join(ROOT, "migrations");
  const names = await readdir(dir);
  const migrations = await Promise.all(
    names.toSorted().map(async (name) => {
      const text = await readFile(path.join(dir, name), "utf8");
      return text;
    }),
  );
  const seed = await readFile(path.join(ROOT, "seed", "seed.sql"), "utf8");
  return { migrations, seed };
}

/**
 * The in-memory database in the shape saveCorrection takes.
 * @param db The database.
 * @returns The writer.
 */
function writerOf(db: DatabaseSync): Parameters<typeof saveCorrection>[0] {
  return {
    prepare: (sql) => ({
      bind: (...values) => ({
        run: async (): Promise<unknown> => {
          const ran = await Promise.resolve(db.prepare(sql).run(...values));
          return ran;
        },
      }),
    }),
  };
}

const CORRECTION = {
  cityId: "us-new-york",
  evidence: "https://example.org/missions",
  message: "It moved'); DROP TABLE corrections; --",
  missionType: "permanent_mission",
  name: "A reader",
  sourceId: "BLZ",
  topic: "map-location",
} as const;

describe("the corrections table", () => {
  it("stores a correction as given, marked new, and keeps it when the seed runs again", async () => {
    expect.hasAssertions();
    const { migrations, seed } = await schemaAndSeed();
    const db = new DatabaseSync(":memory:");
    for (const script of [...migrations, seed]) {
      db.exec(script);
    }
    await saveCorrection(writerOf(db), CORRECTION, "2026-12-08T10:00:00.000Z");
    db.exec(seed);
    const rows = db.prepare(LIST_CORRECTIONS).all();
    /* Node's SQLite returns null-prototype rows; a clone is plain objects to compare. */
    expect(structuredClone(rows)).toStrictEqual([
      {
        city_id: "us-new-york",
        evidence: "https://example.org/missions",
        id: 1,
        message: "It moved'); DROP TABLE corrections; --",
        mission_type: "permanent_mission",
        name: "A reader",
        received_at: "2026-12-08T10:00:00.000Z",
        source_id: "BLZ",
        status: "new",
        topic: "map-location",
      },
    ]);
  });
});
