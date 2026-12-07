import type { ProblemLog } from "./problem-log.ts";
import type { RowFields } from "./row-fields.ts";

/** Stands for a NULL or missing field, without writing `null`. */
const ABSENT = Symbol("absent");

/**
 * Makes a reader for one row.
 * @param row The row as the database returned it.
 * @param where Names the row in problem messages, e.g. "cities us-new-york".
 * @param problems Where to record problems.
 * @returns The reader.
 */
function rowReader(row: unknown, where: string, problems: ProblemLog): RowFields {
  const fields: Readonly<Record<string, unknown>> =
    typeof row === "object" ? Object.fromEntries(Object.entries(row ?? {})) : {};
  return {
    number(key: string): number {
      const value = fields[key];
      if (typeof value === "number" && Number.isFinite(value)) {
        return value;
      }
      problems.add(`${where}: ${key} is not a number`);
      return Number.NaN;
    },
    optionalNumber(key: string): number {
      const value: unknown = fields[key] ?? ABSENT;
      if (typeof value === "number" && Number.isFinite(value)) {
        return value;
      }
      if (value !== ABSENT) {
        problems.add(`${where}: ${key} is not a number`);
      }
      return Number.NaN;
    },
    optionalText(key: string): string {
      const value: unknown = fields[key] ?? ABSENT;
      if (typeof value === "string") {
        return value;
      }
      if (value !== ABSENT) {
        problems.add(`${where}: ${key} is not text`);
      }
      return "";
    },
    text(key: string): string {
      const value = fields[key];
      if (typeof value === "string" && value !== "") {
        return value;
      }
      problems.add(`${where}: ${key} is missing`);
      return "";
    },
  };
}

export { rowReader };
