import { NONE } from "./none.ts";
import type { Fields, Report } from "./types.ts";

/**
 * Tells whether a parsed JSON value is null.
 * @param value A parsed JSON value.
 * @returns Whether the value is JSON null.
 */
function isJsonNull(value: unknown): boolean {
  return value === null;
}

/**
 * Narrows a parsed JSON value to an object.
 * @param value A parsed JSON value.
 * @param report Where to record a wrong type.
 * @returns The object, or an empty one if the value was not an object.
 */
function asFields(value: unknown, report: Report): Fields {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return Object.fromEntries(Object.entries(value));
  }
  report.add("expected an object");
  return {};
}

/**
 * Narrows a parsed JSON value to a list.
 * @param value A parsed JSON value.
 * @param report Where to record a wrong type.
 * @returns The list, or an empty one if the value was not a list.
 */
function asList(value: unknown, report: Report): readonly unknown[] {
  if (Array.isArray(value)) {
    return value.map((item: unknown) => item);
  }
  report.add("expected a list");
  return [];
}

/**
 * Reads a required, non-empty string field.
 * @param fields The object to read from.
 * @param key The field name.
 * @param report Where to record a missing or wrong value.
 * @returns The string, or "" when it is missing.
 */
function text(fields: Fields, key: string, report: Report): string {
  const value = fields[key];
  if (typeof value === "string" && value !== "") {
    return value;
  }
  report.add(`${key} must be a non-empty string`);
  return "";
}

/**
 * Reads an optional string field. A missing field and JSON null both read as NONE.
 * @param fields The object to read from.
 * @param key The field name.
 * @param report Where to record a wrong type.
 * @returns The string or NONE.
 */
function optionalText(fields: Fields, key: string, report: Report): string | typeof NONE {
  const value = fields[key];
  if (!Object.hasOwn(fields, key) || isJsonNull(value)) {
    return NONE;
  }
  if (typeof value === "string") {
    return value;
  }
  report.add(`${key} must be a string or null`);
  return NONE;
}

/**
 * Reads a required, finite number field.
 * @param fields The object to read from.
 * @param key The field name.
 * @param report Where to record a missing or wrong value.
 * @returns The number, or 0 when it is missing.
 */
function numeric(fields: Fields, key: string, report: Report): number {
  const value = fields[key];
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  report.add(`${key} must be a number`);
  return 0;
}

/**
 * Wraps a report so that every message says where it came from.
 * @param report The report to add to.
 * @param where A short location, such as a file and record.
 * @returns A report that prefixes each message.
 */
function scoped(report: Report, where: string): Report {
  return {
    add: (message: string): void => {
      report.add(`${where}: ${message}`);
    },
  };
}

export { asFields, asList, numeric, optionalText, scoped, text };
