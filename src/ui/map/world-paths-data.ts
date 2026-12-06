/** The map's layers as SVG path data, in map units at zoom 1. */
interface WorldPaths {
  readonly land: string;
  readonly borders: string;
  readonly coast: string;
  readonly graticule: string;
}

export type { WorldPaths };
