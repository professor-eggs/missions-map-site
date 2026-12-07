import type { GeometryCollection, Topology } from "topojson-specification";

/** The Natural Earth country outlines, as world-atlas publishes them. */
type WorldTopology = Topology<{ countries: GeometryCollection }>;

/**
 * One field of a parsed JSON value; anything but an object has no fields.
 * @param value The parsed value.
 * @param key The field.
 * @returns The field's value, or "missing".
 */
function fieldOf(value: unknown, key: string): unknown {
  const fields = new Map(Object.entries(typeof value === "object" ? (value ?? {}) : {}));
  return fields.has(key) ? fields.get(key) : "missing";
}

/**
 * Whether a field holds a list.
 * @param value The parsed value.
 * @param key The field.
 * @returns True when it is a list.
 */
function hasList(value: unknown, key: string): boolean {
  return Array.isArray(fieldOf(value, key));
}

/**
 * Whether a parsed file is the world-atlas countries topology the map draws.
 * @param value The parsed JSON.
 * @returns True when it has the expected shape.
 */
function isWorldTopology(value: unknown): value is WorldTopology {
  const countries = fieldOf(fieldOf(value, "objects"), "countries");
  return (
    fieldOf(value, "type") === "Topology" &&
    hasList(value, "arcs") &&
    hasList(countries, "geometries")
  );
}

export type { WorldTopology };
export { isWorldTopology };
