import { geoDistance, geoInterpolate } from "d3-geo";

import type { GlobeScene } from "@/domain/globe-scene-data.ts";
import type { Place } from "@/domain/place.ts";
import type { GlobeArc, GlobeMarks, LngLat } from "@/ui/globe/globe-marks-data.ts";

/** Points per radian of arc, and the fewest on any arc. */
const POINTS_PER_RADIAN = 40;
const MIN_POINTS = 12;
/** The lift of a short arc, how much more a half-world arc gets, and the most any arc gets. */
const BASE_LIFT = 0.06;
const EXTRA_LIFT = 0.16;
const MAX_LIFT = 0.2;

/**
 * A place as a d3 point.
 * @param place The place.
 * @returns Longitude, latitude.
 */
function lngLat(place: Place): LngLat {
  return [place.lng, place.lat];
}

/**
 * A lifted great-circle line between two points.
 * @param from Where it starts.
 * @param to Where it ends.
 * @param end Which of the two is the scene's end, where its dot goes.
 * @returns The arc.
 */
function arcBetween(from: LngLat, to: LngLat, end: LngLat): GlobeArc {
  const distance = geoDistance([...from], [...to]);
  const along = geoInterpolate([...from], [...to]);
  const count = Math.max(MIN_POINTS, Math.round(distance * POINTS_PER_RADIAN));
  return {
    end,
    lift: Math.min(MAX_LIFT, BASE_LIFT + (EXTRA_LIFT * distance) / Math.PI),
    points: Array.from({ length: count + 1 }, (_, index) => along(index / count)),
  };
}

/**
 * The globe's lines and dots for a scene: from the origin out to each end, or in from each end
 * to the origin. With no origin (the OECS) there are dots only.
 * @param scene The scene.
 * @returns The marks.
 */
function globeMarks(scene: GlobeScene): GlobeMarks {
  const ends = scene.ends.flatMap((end) => (end.place ? [lngLat(end.place)] : []));
  if (!scene.origin) {
    return { arcs: [], ends, endsFirst: false };
  }
  const origin = lngLat(scene.origin);
  const arcs = ends
    .toSorted(
      (left, right) => geoDistance([...origin], [...left]) - geoDistance([...origin], [...right]),
    )
    .map((end) =>
      scene.direction === "out" ? arcBetween(origin, end, end) : arcBetween(end, origin, end),
    );
  return { arcs, ends, endsFirst: scene.direction === "in", origin };
}

export { globeMarks };
