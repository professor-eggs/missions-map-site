import type { Matrix } from "@/domain/build-matrix.ts";
import type { GlobeScene } from "@/domain/globe-scene-data.ts";
import { allCitiesScene, globeScene } from "@/domain/globe-scene.ts";
import type { Source } from "@/domain/source.ts";
import type { Messages } from "@/ui/i18n/messages.ts";
import type { Selection } from "@/ui/selection-data.ts";

/**
 * What the globe shows for the home page's selection: an open city's diplomatic missions
 * arriving from each country's capital, an open country's leaving its capital, or with
 * nothing open every city as a dot.
 * @param matrix The matrix.
 * @param selection What is open.
 * @returns The scene.
 */
function homeGlobeScene(matrix: Matrix, selection: Selection): GlobeScene {
  const { cityId, sourceId } = selection;
  let scene: GlobeScene | false = false;
  if (typeof cityId === "string") {
    scene = globeScene(matrix, { cityId, kind: "city" });
  } else if (typeof sourceId === "string") {
    scene = globeScene(matrix, { kind: "source", sourceId });
  }
  return scene === false ? allCitiesScene(matrix) : scene;
}

/**
 * The organisations shown that have no stored seat and so no line: the OECS, open itself or
 * among a city's. Every published CARICOM country has a capital (publishing refuses one
 * without), so only organisations can lack a place.
 * @param matrix The matrix.
 * @param scene The scene.
 * @returns The organisations, in table order.
 */
function seatless(matrix: Matrix, scene: GlobeScene): readonly Source[] {
  const chosen = scene.direction === "out" && !scene.origin && scene.id !== "";
  const ids = new Set([
    ...(chosen ? [scene.id] : []),
    ...scene.ends.filter((end) => end.kind === "organization" && !end.place).map((end) => end.id),
  ]);
  return matrix.sources.filter((source) => source.kind !== "state" && ids.has(source.id));
}

/**
 * The note on the globe for organisations with no line, or "" when all have one.
 * @param sources The organisations with no stored seat.
 * @param messages The site's words.
 * @returns The note.
 */
function seatNote(sources: readonly Source[], messages: Messages): string {
  return sources.map((source) => messages.globeNoSeat(source.shortName)).join(" ");
}

export { homeGlobeScene, seatNote, seatless };
