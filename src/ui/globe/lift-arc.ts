import { geoRotation } from "d3-geo";

import type { GlobeArc, ScreenPoint } from "./globe-marks-data.ts";
import type { GlobeView } from "./globe-view-data.ts";

const DEGREES = 180;

/**
 * Projects the first points of an arc, lifted off the surface: highest at the middle, so a
 * line between far cities clears the globe's edge instead of running along it. A lifted point
 * behind the globe stays visible while it rises past the globe's outline.
 * @param view The globe.
 * @param arc The arc.
 * @param count How many segments to project.
 * @returns The screen points.
 */
function liftArc(view: () => GlobeView, arc: GlobeArc, count: number): readonly ScreenPoint[] {
  const { projection } = view();
  const rotate = geoRotation(projection.rotate());
  const radius = projection.scale();
  const [centreX, centreY] = projection.translate();
  const last = arc.points.length - 1;
  return arc.points.slice(0, count + 1).map((point, index) => {
    const [lambda = 0, phi = 0] = rotate([...point]).map(
      (degrees) => (degrees * Math.PI) / DEGREES,
    );
    const height = radius * (1 + arc.lift * Math.sin((Math.PI * index) / last));
    const across = centreX + height * Math.cos(phi) * Math.sin(lambda);
    const up = centreY - height * Math.sin(phi);
    const front = Math.cos(phi) * Math.cos(lambda) >= 0;
    return {
      left: across,
      top: up,
      visible: front || Math.hypot(across - centreX, up - centreY) > radius,
    };
  });
}

export { liftArc };
