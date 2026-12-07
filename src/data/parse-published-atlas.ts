import type { City } from "@/domain/city.ts";
import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import type { Mission } from "@/domain/mission.ts";
import type { Problems } from "@/domain/problems.ts";
import { publishAtlas } from "@/domain/publish-atlas.ts";
import type { Region } from "@/domain/region.ts";
import type { Source } from "@/domain/source.ts";

import type { ProblemLog } from "./problem-log.ts";
import { rowReader } from "./row-reader.ts";
import { isMissionStatus, isMissionType, isSourceKind } from "./vocabulary.ts";

/** The atlas the browser may show, or every problem found in what the server sent. */
type Received = { readonly ok: true; readonly atlas: DisplayedAtlas } | Problems;

/**
 * One field of a parsed JSON object. Callers check `hasField` first.
 * @param value The parsed value.
 * @param key The field.
 * @returns The field's value.
 */
function fieldOf(value: unknown, key: string): unknown {
  const fields = new Map(Object.entries(typeof value === "object" ? (value ?? {}) : {}));
  return fields.get(key);
}

/**
 * Whether a parsed JSON object has a field.
 * @param value The parsed value.
 * @param key The field.
 * @returns True when the field is present.
 */
function hasField(value: unknown, key: string): boolean {
  return typeof value === "object" && value !== null && Object.hasOwn(value, key);
}

/**
 * The entries of one list field of the response, or none (and a problem) when it is not a list.
 * @param body The parsed response.
 * @param key The field.
 * @param problems Where to record problems.
 * @returns The entries.
 */
function listOf(body: unknown, key: string, problems: ProblemLog): readonly unknown[] {
  const value = hasField(body, key) ? fieldOf(body, key) : "absent";
  if (Array.isArray(value)) {
    return value;
  }
  problems.add(`atlas: ${key} is not a list`);
  return [];
}

/**
 * Reads the regions.
 * @param body The parsed response.
 * @param problems Where to record problems.
 * @returns The regions.
 */
function readRegions(body: unknown, problems: ProblemLog): readonly Region[] {
  return listOf(body, "regions", problems).map((entry, index) => {
    const read = rowReader(entry, `regions[${String(index)}]`, problems);
    return { id: read.text("id"), name: read.text("name"), order: read.number("order") };
  });
}

/**
 * Reads a source's capital, when it has one.
 * @param entry The source entry.
 * @param where Where the entry sits, for problems.
 * @param problems Where to record problems.
 * @returns The capital as a spreadable field, or nothing.
 */
function readCapital(entry: unknown, where: string, problems: ProblemLog): Pick<Source, "capital"> {
  if (!hasField(entry, "capital")) {
    return {};
  }
  const read = rowReader(fieldOf(entry, "capital"), `${where}.capital`, problems);
  return { capital: { lat: read.number("lat"), lng: read.number("lng"), name: read.text("name") } };
}

/**
 * Reads one source.
 * @param entry The entry.
 * @param where Where it sits, for problems.
 * @param problems Where to record problems.
 * @returns The source.
 */
function readSource(entry: unknown, where: string, problems: ProblemLog): Source {
  const read = rowReader(entry, where, problems);
  const kind = read.text("kind");
  if (!isSourceKind(kind)) {
    problems.add(`${where}: unknown kind ${kind}`);
  }
  return {
    id: read.text("id"),
    kind: isSourceKind(kind) ? kind : "state",
    name: read.text("name"),
    order: read.number("order"),
    shortName: read.text("shortName"),
    ...readCapital(entry, where, problems),
  };
}

/**
 * Reads the sources.
 * @param body The parsed response.
 * @param problems Where to record problems.
 * @returns The sources.
 */
function readSources(body: unknown, problems: ProblemLog): readonly Source[] {
  return listOf(body, "sources", problems).map((entry, index) =>
    readSource(entry, `sources[${String(index)}]`, problems),
  );
}

/**
 * Reads one city.
 * @param entry The entry.
 * @param where Where it sits, for problems.
 * @param problems Where to record problems.
 * @returns The city.
 */
function readCity(entry: unknown, where: string, problems: ProblemLog): City {
  const read = rowReader(entry, where, problems);
  const label = read.optionalText("label");
  return {
    countryIso3: read.text("countryIso3"),
    countryName: read.text("countryName"),
    id: read.text("id"),
    lat: read.number("lat"),
    lng: read.number("lng"),
    name: read.text("name"),
    regionId: read.text("regionId"),
    ...(label === "" ? {} : { label }),
  };
}

/**
 * Reads the cities.
 * @param body The parsed response.
 * @param problems Where to record problems.
 * @returns The cities.
 */
function readCities(body: unknown, problems: ProblemLog): readonly City[] {
  return listOf(body, "cities", problems).map((entry, index) =>
    readCity(entry, `cities[${String(index)}]`, problems),
  );
}

/**
 * Reads the missions, dropping (with a problem) any whose type or status is unknown.
 * @param body The parsed response.
 * @param problems Where to record problems.
 * @returns The missions.
 */
function readMissions(body: unknown, problems: ProblemLog): readonly Mission[] {
  return listOf(body, "missions", problems).flatMap((entry, index) => {
    const where = `missions[${String(index)}]`;
    const read = rowReader(entry, where, problems);
    const type = read.text("type");
    const status = read.text("status");
    if (!isMissionType(type) || !isMissionStatus(status)) {
      problems.add(`${where}: unknown type ${type} or status ${status}`);
      return [];
    }
    const placeId = read.optionalText("googlePlaceId");
    const joint = read.optionalText("jointMission");
    return [
      {
        cityId: read.text("cityId"),
        sourceId: read.text("sourceId"),
        status,
        type,
        ...(placeId === "" ? {} : { googlePlaceId: placeId }),
        ...(joint === "" ? {} : { jointMission: joint }),
      },
    ];
  });
}

/**
 * Checks what /api/atlas sent, field by field, then runs the domain's own validation and
 * publishing again, so the browser never trusts the shape of a response it did not make.
 * @param body The parsed JSON body.
 * @returns The atlas, or the problems found.
 */
function parsePublishedAtlas(body: unknown): Received {
  const found: string[] = [];
  const problems: ProblemLog = {
    add(problem: string): void {
      found.push(problem);
    },
  };
  const updatedOn = rowReader(body, "atlas", problems).text("updatedOn");
  const atlas = {
    cities: readCities(body, problems),
    missions: readMissions(body, problems),
    regions: readRegions(body, problems),
    sources: readSources(body, problems),
    updatedOn,
  };
  return found.length > 0 ? { ok: false, problems: found } : publishAtlas(atlas);
}

export { parsePublishedAtlas };
