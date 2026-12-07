import type { merge, mesh } from "topojson-client";

/** The world's outlines as geographic shapes, before any projection. */
interface WorldLayers {
  readonly land: ReturnType<typeof merge>;
  readonly borders: ReturnType<typeof mesh>;
  readonly coast: ReturnType<typeof mesh>;
}

export type { WorldLayers };
