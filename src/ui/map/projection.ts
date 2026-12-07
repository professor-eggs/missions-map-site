import { geoMercator } from "d3-geo";

/** The projection's scale at zoom 1; the zoom transform scales from here. */
const BASE_SCALE = 1000;
/** The width of the whole world at zoom 1, in projected units. */
const WORLD_WIDTH = (Math.PI + Math.PI) * BASE_SCALE;

/** Web Mercator centred on 0°, 0° at the projected origin, as in the approved moodboard. */
const mercator = geoMercator().scale(BASE_SCALE).translate([0, 0]);

/**
 * Projects a point to map units at zoom 1.
 * @param lng Longitude, WGS84 degrees.
 * @param lat Latitude, WGS84 degrees.
 * @returns The projected x and y.
 */
function project(lng: number, lat: number): readonly [number, number] {
  return mercator([lng, lat]) ?? [0, 0];
}

export { mercator, project, WORLD_WIDTH };
