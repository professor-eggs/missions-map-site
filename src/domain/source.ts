import type { Place } from "./place.ts";

/** Whether a source is a country or an organisation (such as the OECS). */
type SourceKind = "state" | "organization";

/**
 * Who keeps diplomatic missions abroad: a country, or an organisation with joint missions.
 * Sources sort by `order`, the column order of the reviewed matrix.
 */
interface Source {
  /** ISO 3166-1 alpha-3 for a country ("JAM"), an upper-case code for an organisation ("OECS"). */
  readonly id: string;
  /** Official short name, from the data, for display ("Saint Vincent and the Grenadines"). */
  readonly name: string;
  /** Compact column header, from the data ("SVG"). Never shown in place of `name` in prose. */
  readonly shortName: string;
  readonly kind: SourceKind;
  readonly order: number;
  /**
   * A country's capital, where the country view centres the map. Every state has one;
   * an organisation has none (the OECS's seat is not stored as a city).
   */
  readonly capital?: Place;
}

export type { Source };
