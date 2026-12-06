import type { Place } from "./place.ts";

/** What the globe shows: one CARICOM country's diplomatic missions, or one city's. */
type GlobeChoice =
  | { readonly kind: "source"; readonly sourceId: string }
  | { readonly kind: "city"; readonly cityId: string };

/** One end of the globe's lines, and one row of its table. */
interface GlobeEnd {
  readonly id: string;
  /** A host city, a CARICOM country, or an organisation such as the OECS. */
  readonly kind: "city" | "state" | "organization";
  /** The city, or the CARICOM country. */
  readonly name: string;
  /** The city's country (never its row label: this reads as a country); empty for a source. */
  readonly detail: string;
  /** Where its line ends. Absent for an organisation, whose seat is not stored. */
  readonly place?: Place;
}

/**
 * The lines the globe draws. A country's missions run out from its capital to each city; a
 * city's run in from each country's capital. The origin is absent for the OECS, whose seat is
 * not stored, so its cities show as dots with no lines.
 */
interface GlobeScene {
  readonly direction: "out" | "in";
  /** The chosen country's capital, or the chosen city. */
  readonly origin?: Place;
  /** The source or city chosen, by id. */
  readonly id: string;
  /** The source or city chosen, by name. */
  readonly title: string;
  /** For a city, its country; empty for a source. */
  readonly detail: string;
  readonly ends: readonly GlobeEnd[];
}

export type { GlobeChoice, GlobeEnd, GlobeScene };
