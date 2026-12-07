import type { Matrix } from "@/domain/build-matrix.ts";
import type { Source } from "@/domain/source.ts";
import type { DotCity } from "@/ui/map/map-dots.ts";

/** The home page's lookups, built once from the matrix. */
interface HomeModel {
  readonly matrix: Matrix;
  /** Every city in the table with the countries (and the OECS) that have a mission there. */
  readonly dots: readonly DotCity[];
  readonly cities: ReadonlyMap<string, DotCity>;
  readonly sources: ReadonlyMap<string, Source>;
  /** How many CARICOM countries (not counting organisations) have a mission in the table. */
  readonly countries: number;
  /** The short names of the organisations (such as the OECS) with a mission in the table. */
  readonly organizations: readonly string[];
}

/**
 * The home page's lookups.
 * @param matrix The table.
 * @returns The lookups.
 */
function homeModel(matrix: Matrix): HomeModel {
  const dots = matrix.groups.flatMap((group) =>
    group.rows.map((row): DotCity => ({ city: row.city, sourceIds: row.sourceIds })),
  );
  const shown = matrix.sources.filter((source) => (matrix.totals.get(source.id) ?? 0) > 0);
  return {
    cities: new Map(dots.map((dot) => [dot.city.id, dot])),
    countries: shown.filter((source) => source.kind === "state").length,
    dots,
    matrix,
    organizations: shown
      .filter((source) => source.kind === "organization")
      .map((source) => source.shortName),
    sources: new Map(matrix.sources.map((source) => [source.id, source])),
  };
}

export type { HomeModel };
export { homeModel };
