/*
 * Which fields the public copy left out, so the person running the export sees a field that
 * a list in redact.ts does not name yet. Notes are left out on purpose and are not reported.
 */

/** Fields left out on purpose. */
const PRIVATE_FIELDS = new Set(["note", "notes"]);

/**
 * Every field path in a parsed JSON value, with list positions folded ("missions[].city_id").
 * Paths repeat once per occurrence.
 * @param value The value.
 * @param prefix The path so far.
 * @returns The paths.
 */
function fieldPaths(value: unknown, prefix: string): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item: unknown) => fieldPaths(item, `${prefix}[]`));
  }
  if (typeof value !== "object" || value === null) {
    return [];
  }
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    const inner = fieldPaths(child, path);
    inner.unshift(path);
    return inner;
  });
}

/**
 * The fields of the original that its public copy does not have, apart from notes.
 * @param original The parsed file from the data repository.
 * @param copy Its public copy.
 * @returns The dropped field paths, sorted.
 */
function droppedFields(original: unknown, copy: unknown): string[] {
  const kept = new Set(fieldPaths(copy, ""));
  return [...new Set(fieldPaths(original, ""))]
    .filter((path) => !kept.has(path))
    .filter((path) => !path.split(/[.[\]]+/u).some((part) => PRIVATE_FIELDS.has(part)))
    .toSorted();
}

export { droppedFields };
