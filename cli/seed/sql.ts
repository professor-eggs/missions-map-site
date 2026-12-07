import { NONE } from "./none.ts";
import type { SqlValue } from "./types.ts";

/** D1 caps a single statement at 100 KB, so long inserts are split into chunks of this many rows. */
const ROWS_PER_INSERT = 100;

/**
 * Writes one value as a SQL literal.
 * @param value A row value. Undefined means the row lacks a column, which is a bug, not NULL.
 * @returns The literal.
 */
function literal(value: SqlValue | undefined): string {
  if (value === NONE) {
    return "NULL";
  }
  if (typeof value === "number") {
    return String(value);
  }
  if (typeof value === "string") {
    return `'${value.replaceAll("'", "''")}'`;
  }
  throw new TypeError("A seed row is missing a column");
}

/**
 * Writes the INSERT statements for one table.
 * @param table The table name.
 * @param columns The columns, in the order they are written.
 * @param rows The rows to insert.
 * @returns The statements, or "" when there are no rows.
 */
function insert(
  table: string,
  columns: readonly string[],
  rows: readonly Readonly<Record<string, SqlValue>>[],
): string {
  const statements: string[] = [];
  for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
    const values = rows
      .slice(start, start + ROWS_PER_INSERT)
      .map((row) => `  (${columns.map((column) => literal(row[column])).join(", ")})`)
      .join(",\n");
    statements.push(`INSERT INTO ${table} (${columns.join(", ")}) VALUES\n${values};\n`);
  }
  return statements.join("\n");
}

export { insert };
