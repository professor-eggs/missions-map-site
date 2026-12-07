import { zoomIdentity } from "d3-zoom";

import { project, WORLD_WIDTH } from "./projection.ts";
import type { Size } from "./size.ts";
import type { ZoomTransform } from "./zoom-transform.ts";

/** Where the map opens: the Caribbean, about 42° of longitude across (approved moodboard). */
const START_LNG = -70;
const START_LAT = 16;
const START_SPAN_DEG = 42;
const FULL_TURN_DEG = 360;
/** How close the map may zoom, as a multiple of the whole-world zoom. */
const MAX_ZOOM_FACTOR = 60;
/** Zoom for a city: at least this much of the opening zoom, and at most three times it. */
const CITY_ZOOM_MIN = 1.8;
const CITY_ZOOM_MAX = 3;
/** Zoom for a country view, relative to the opening zoom. */
const COUNTRY_ZOOM = 1.4;
const HALF = 0.5;

/**
 * The zoom at which the whole world is exactly as wide as the map.
 * @param size The map's size.
 * @returns The zoom.
 */
function worldZoom(size: Size): number {
  return size.width / WORLD_WIDTH;
}

/**
 * The closest the map may zoom.
 * @param size The map's size.
 * @returns The zoom.
 */
function maxZoom(size: Size): number {
  return worldZoom(size) * MAX_ZOOM_FACTOR;
}

/**
 * The transform that puts a point at a screen position at a zoom.
 * @param point The point, [longitude, latitude].
 * @param at Where it should appear: x and y in screen pixels.
 * @param zoom The zoom.
 * @returns The transform.
 */
function transformTo(
  point: readonly [number, number],
  at: readonly [number, number],
  zoom: number,
): ZoomTransform {
  const [mapX, mapY] = project(point[0], point[1]);
  return zoomIdentity.translate(at[0] - mapX * zoom, at[1] - mapY * zoom).scale(zoom);
}

/**
 * The opening view: the Caribbean, centred.
 * @param size The map's size.
 * @returns The transform.
 */
function startTransform(size: Size): ZoomTransform {
  const zoom = size.width / ((START_SPAN_DEG / FULL_TURN_DEG) * WORLD_WIDTH);
  return transformTo([START_LNG, START_LAT], [size.width * HALF, size.height * HALF], zoom);
}

/**
 * How close to zoom for a city: closer than the opening view, keeping a closer zoom the
 * visitor already chose, but never so close that the neighbourhood is lost.
 * @param size The map's size.
 * @param current The zoom now.
 * @returns The zoom.
 */
function cityZoom(size: Size, current: number): number {
  const start = startTransform(size).k;
  return Math.min(start * CITY_ZOOM_MAX, Math.max(current, start * CITY_ZOOM_MIN));
}

/**
 * How close to zoom for a country view.
 * @param size The map's size.
 * @returns The zoom.
 */
function countryZoom(size: Size): number {
  return startTransform(size).k * COUNTRY_ZOOM;
}

/**
 * Where a point appears on screen under a transform.
 * @param transform The transform.
 * @param lng Longitude.
 * @param lat Latitude.
 * @returns x and y in screen pixels.
 */
function screenOf(transform: ZoomTransform, lng: number, lat: number): readonly [number, number] {
  const [mapX, mapY] = project(lng, lat);
  return [transform.x + mapX * transform.k, transform.y + mapY * transform.k];
}

export { cityZoom, countryZoom, maxZoom, screenOf, startTransform, transformTo, worldZoom };
