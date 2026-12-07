import type { City } from "@/domain/city.ts";

import { screenOf, worldZoom } from "./camera.ts";
import type { Size } from "./size.ts";
import type { ZoomTransform } from "./zoom-transform.ts";

/** Dot radius for a city with one CARICOM country, and the extra for the busiest city. */
const BASE_RADIUS = 3;
const EXTRA_RADIUS = 5;
/** Dots grow a little as the map zooms in, up to this factor. */
const MAX_GROWTH = 1.5;
/** The zoom (in whole-world zooms) at which dots start to grow. */
const GROWTH_START = 6;
/** Dots this far outside the map are skipped. */
const OFFSCREEN = 20;

/** One city on the map. */
interface DotCity {
  readonly city: City;
  readonly sourceIds: ReadonlySet<string>;
}

/** One dot to draw, in screen pixels. */
interface Dot {
  readonly cityId: string;
  readonly left: number;
  readonly top: number;
  readonly radius: number;
  readonly dim: boolean;
  readonly active: boolean;
}

/** What the dots depend on. */
interface DotInput {
  readonly cities: readonly DotCity[];
  readonly transform: ZoomTransform;
  readonly size: Size;
  /** The open city, ringed. */
  readonly activeId?: string;
  /** In a country view, the country: cities without its diplomatic mission are dimmed. */
  readonly sourceId?: string;
}

/**
 * The dots on screen: one per city, sized by how many CARICOM countries have a diplomatic
 * mission there (the approved moodboard's sizing), dimmed in a country view where that
 * country has none.
 * @param input The cities, the view and the selection.
 * @returns The dots inside the map.
 */
function mapDots(input: DotInput): readonly Dot[] {
  const { activeId, cities, size, sourceId, transform } = input;
  const counts = cities.map((entry) => entry.sourceIds.size);
  const most = Math.max(1, ...counts);
  const zoomedIn = Math.sqrt(transform.k / (worldZoom(size) * GROWTH_START));
  const growth = Math.min(MAX_GROWTH, Math.max(1, zoomedIn));
  return cities.flatMap((entry) => {
    const [left, top] = screenOf(transform, entry.city.lng, entry.city.lat);
    const outside =
      left < -OFFSCREEN ||
      top < -OFFSCREEN ||
      left > size.width + OFFSCREEN ||
      top > size.height + OFFSCREEN;
    const share = most > 1 ? (entry.sourceIds.size - 1) / (most - 1) : 0;
    return outside
      ? []
      : [
          {
            active: entry.city.id === activeId,
            cityId: entry.city.id,
            dim: typeof sourceId === "string" && !entry.sourceIds.has(sourceId),
            left,
            radius: (BASE_RADIUS + EXTRA_RADIUS * share) * growth,
            top,
          },
        ];
  });
}

/**
 * The dot under a point, if one is close enough to count as a click on it.
 * @param dots The dots.
 * @param point The point, [left, top] in map pixels.
 * @param reach How far from a dot's centre still counts.
 * @returns The city id, or undefined.
 */
function dotAt(
  dots: readonly Dot[],
  point: readonly [number, number],
  reach: number,
): string | undefined {
  const near = dots
    .map((dot) => ({
      distance: Math.hypot(dot.left - point[0], dot.top - point[1]),
      id: dot.cityId,
    }))
    .filter((dot) => dot.distance < reach)
    .toSorted((left, right) => left.distance - right.distance);
  return near[0]?.id;
}

export type { Dot, DotCity };
export { dotAt, mapDots };
