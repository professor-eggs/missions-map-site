/**
 * The zoom transform from d3 (x, y and scale k), re-exported on its own: a module cannot import
 * a value and a type from the same package under the lint rules, and the map needs both.
 */
export type { ZoomTransform } from "d3-zoom";
