import type { Correction } from "@/domain/correction.ts";

/**
 * The little storing a correction needs from a database: a statement with bound values that is
 * run once. Cloudflare's D1Database fits it, and tests pass a stand-in.
 */
interface SqlWriter {
  readonly prepare: (sql: string) => {
    readonly bind: (...values: readonly string[]) => { readonly run: () => Promise<unknown> };
  };
}

const INSERT_CORRECTION = `INSERT INTO corrections
  (received_at, topic, source_id, city_id, mission_type, message, evidence, name)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

/**
 * Stores a checked correction in the private corrections table (migrations/0005_corrections.sql).
 * The sender's words are bound as values, never written into the SQL.
 * @param db The database.
 * @param correction The checked correction.
 * @param receivedAt When it arrived, as an ISO 8601 time.
 */
async function saveCorrection(
  db: SqlWriter,
  correction: Correction,
  receivedAt: string,
): Promise<void> {
  await db
    .prepare(INSERT_CORRECTION)
    .bind(
      receivedAt,
      correction.topic,
      correction.sourceId,
      correction.cityId,
      correction.missionType,
      correction.message,
      correction.evidence,
      correction.name,
    )
    .run();
}

export { saveCorrection };
