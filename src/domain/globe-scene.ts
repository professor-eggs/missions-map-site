import type { Matrix } from "./build-matrix.ts";
import { citiesOfSource } from "./cities-of-source.ts";
import type { City } from "./city.ts";
import type { GlobeChoice, GlobeEnd, GlobeScene } from "./globe-scene-data.ts";
import type { Source } from "./source.ts";

/**
 * A city as an end of the globe's lines.
 * @param city The city.
 * @returns The end.
 */
function cityEnd(city: City): GlobeEnd {
  return {
    detail: city.countryName,
    id: city.id,
    kind: "city",
    name: city.name,
    place: { lat: city.lat, lng: city.lng, name: city.name },
  };
}

/**
 * A CARICOM country (or the OECS) as an end of the globe's lines, at its capital.
 * @param source The source.
 * @returns The end; no place for an organisation.
 */
function sourceEnd(source: Source): GlobeEnd {
  return {
    detail: "",
    id: source.id,
    kind: source.kind,
    name: source.name,
    ...(source.capital ? { place: source.capital } : {}),
  };
}

/**
 * One source's diplomatic missions, in the table's order: the same cities as its country view.
 * @param matrix The matrix.
 * @param source The source.
 * @returns The scene.
 */
function sourceScene(matrix: Matrix, source: Source): GlobeScene {
  const ends = citiesOfSource(matrix, source.id).map((city) => cityEnd(city));
  return {
    detail: "",
    direction: "out",
    ends,
    id: source.id,
    title: source.name,
    ...(source.capital ? { origin: source.capital } : {}),
  };
}

/**
 * What the globe shows for a choice: a source's diplomatic missions from its capital, or a
 * city's from each source's capital, both in the table's order. Only what the matrix shows can
 * appear, so consulates never do.
 * @param matrix The matrix.
 * @param choice The source or city chosen.
 * @returns The scene, or nothing when the choice is not in the matrix.
 */
function globeScene(matrix: Matrix, choice: GlobeChoice): GlobeScene | false {
  if (choice.kind === "source") {
    const source = matrix.sources.find((candidate) => candidate.id === choice.sourceId);
    return source ? sourceScene(matrix, source) : false;
  }
  const row = matrix.groups
    .flatMap((group) => group.rows)
    .find((candidate) => candidate.city.id === choice.cityId);
  if (!row) {
    return false;
  }
  return {
    detail: row.city.countryName,
    direction: "in",
    ends: matrix.sources
      .filter((source) => row.sourceIds.has(source.id))
      .map((source) => sourceEnd(source)),
    id: row.city.id,
    origin: { lat: row.city.lat, lng: row.city.lng, name: row.city.name },
    title: row.city.name,
  };
}

/**
 * What the globe shows with nothing chosen: every city in the table as a dot, with no lines.
 * @param matrix The matrix.
 * @returns The scene.
 */
function allCitiesScene(matrix: Matrix): GlobeScene {
  return {
    detail: "",
    direction: "out",
    ends: matrix.groups.flatMap((group) => group.rows.map((row) => cityEnd(row.city))),
    id: "",
    title: "",
  };
}

export { allCitiesScene, globeScene };
