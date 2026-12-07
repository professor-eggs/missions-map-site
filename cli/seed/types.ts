import type { COLUMNS } from "./columns.ts";
import type { NONE } from "./none.ts";

/** A value that can be written into a SQL literal. */
type SqlValue = string | number | typeof NONE;

/** A table that the seed writes. */
type Table = keyof typeof COLUMNS;

/**
 * One row of a table: exactly its columns, no more and no fewer, so a misspelled or missing
 * column is a type error rather than a silent NULL. Distributes over a union of tables.
 */
type RowOf<Name extends Table> = Name extends Table
  ? Readonly<Record<(typeof COLUMNS)[Name][number], SqlValue>>
  : never;

/** Collects validation problems so that one run reports all of them. */
interface Report {
  readonly add: (message: string) => void;
}

/** An object read from a data file. */
type Fields = Readonly<Record<string, unknown>>;

/** Reads one data file, relative to the repository root, as parsed JSON. */
type Load = (path: string) => unknown;

/** What the reference data step produces, for the mission and claim steps to check against. */
interface Reference {
  readonly regions: readonly RowOf<"regions">[];
  readonly countries: readonly RowOf<"countries">[];
  readonly cities: readonly RowOf<"cities">[];
  readonly organizations: readonly RowOf<"organizations">[];
  readonly orgLocations: readonly RowOf<"org_locations">[];
  readonly sources: readonly RowOf<"source_states">[];
  readonly iso2ByIso3: ReadonlyMap<string, string>;
  readonly countryOfCity: ReadonlyMap<string, string>;
}

/** Everything one build step needs. */
interface Step {
  readonly load: Load;
  readonly report: Report;
}

/** The result of a build: the SQL, row counts for the summary line, and any problems found. */
interface Seed {
  readonly sql: string;
  readonly counts: Readonly<Record<string, number>>;
  readonly problems: readonly string[];
}

export type { Fields, Load, Reference, Report, RowOf, Seed, SqlValue, Step, Table };
