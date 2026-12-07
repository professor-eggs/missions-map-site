import { describe, expect, it } from "vitest";

import { worldPaths } from "./world-paths.ts";
import type { WorldTopology } from "./world-topology.ts";

/** The right square's own arc: the shared edge is arc 0, the left square's rest is arc 1. */
const RIGHT_REST = 2;

/**
 * Two squares side by side that share one edge (arc 0), filed under two country ids.
 * @param left The left square's id.
 * @param right The right square's id.
 * @returns The topology.
 */
function neighbours(left: string, right: string): WorldTopology {
  return {
    arcs: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [0, 1],
        [-1, 1],
        [-1, 0],
        [0, 0],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    ],
    objects: {
      countries: {
        geometries: [
          { arcs: [[0, 1]], id: left, type: "Polygon" },
          { arcs: [[-1, RIGHT_REST]], id: right, type: "Polygon" },
        ],
        type: "GeometryCollection",
      },
    },
    type: "Topology",
  };
}

describe("world paths", () => {
  it("draws the border between two countries", () => {
    expect.hasAssertions();
    const paths = worldPaths(() => neighbours("504", "012"));
    expect(paths.borders).not.toBe("");
    expect(paths.land).not.toBe("");
  });

  it("draws no border between Morocco and Western Sahara", () => {
    expect.hasAssertions();
    const paths = worldPaths(() => neighbours("504", "732"));
    expect(paths.borders).toBe("");
    expect(paths.land).not.toBe("");
  });

  it("leaves Antarctica out", () => {
    expect.hasAssertions();
    const paths = worldPaths(() => neighbours("010", "010"));
    expect([paths.land, paths.coast]).toStrictEqual(["", ""]);
  });
});
