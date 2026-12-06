import type { Matrix } from "./build-matrix.ts";
import type { City } from "./city.ts";

/**
 * The country view: every city where one source keeps a diplomatic mission, in matrix order.
 * A shared OECS embassy belongs to the OECS only, so it appears under the OECS and not under
 * its member states; the data already holds it that way.
 * @param matrix The matrix.
 * @param sourceId The source.
 * @returns The cities, in the order the table shows them.
 */
function citiesOfSource(matrix: Matrix, sourceId: string): readonly City[] {
  return matrix.groups.flatMap((group) =>
    group.rows.filter((row) => row.sourceIds.has(sourceId)).map((row) => row.city),
  );
}

export { citiesOfSource };
