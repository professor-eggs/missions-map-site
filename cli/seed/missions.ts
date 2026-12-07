import { asFields, asList, optionalText, scoped, text } from "./fields.ts";
import { NONE } from "./none.ts";
import type { Fields, Reference, Report, RowOf, Step } from "./types.ts";
import {
  CONFIDENCE,
  EVIDENCE_KINDS,
  ISO_DATE,
  MISSION_TYPES,
  STATUSES,
  WEB_URL,
} from "./vocabulary.ts";

/** Missions and their evidence, numbered in the order they are read. */
interface MissionRows {
  readonly missions: RowOf<"missions">[];
  readonly evidence: RowOf<"mission_evidence">[];
}

/**
 * Reports a field whose value is outside its allowed set.
 * @param field The field's name and the value read.
 * @param field.name The field name, used in the message.
 * @param field.value The value read.
 * @param allowed The allowed values.
 * @param report Where to report.
 */
function checkIn(
  field: { readonly name: string; readonly value: string },
  allowed: ReadonlySet<string>,
  report: Report,
): void {
  if (!allowed.has(field.value)) {
    report.add(`bad ${field.name} ${field.value}`);
  }
}

/**
 * Reads one evidence entry of a mission.
 * @param value The raw entry.
 * @param missionId The mission it supports.
 * @param report Where to record problems.
 * @returns The evidence row.
 */
function evidenceRow(value: unknown, missionId: number, report: Report): RowOf<"mission_evidence"> {
  const fields = asFields(value, report);
  const kind = text(fields, "kind", report);
  const checkedAt = optionalText(fields, "checked_at", report);
  const url = optionalText(fields, "url", report);
  checkIn({ name: "evidence kind", value: kind }, EVIDENCE_KINDS, report);
  if (url === NONE || !WEB_URL.test(url) || checkedAt === NONE || !ISO_DATE.test(checkedAt)) {
    report.add("evidence needs an http(s) url and an ISO checked_at");
  }
  return {
    checked_at: checkedAt,
    kind,
    mission_id: missionId,
    note: optionalText(fields, "note", report),
    url,
  };
}

/**
 * Builds a mission row after checking its enumerated fields.
 * @param fields One entry of a missions file.
 * @param ids The mission's sequence number and its source.
 * @param ids.id The mission's sequence number.
 * @param ids.sourceId The source that holds the mission.
 * @param report Where to record problems.
 * @returns The mission row.
 */
function missionRow(
  fields: Fields,
  ids: { readonly id: number; readonly sourceId: string },
  report: Report,
): RowOf<"missions"> {
  const row = {
    city_id: text(fields, "city_id", report),
    confidence: text(fields, "confidence", report),
    google_place_id: optionalText(fields, "google_place_id", report),
    id: ids.id,
    joint_mission: optionalText(fields, "joint_mission", report),
    mission_type: text(fields, "mission_type", report),
    notes: optionalText(fields, "notes", report),
    source_id: ids.sourceId,
    status: text(fields, "status", report),
    verified_at: optionalText(fields, "verified_at", report),
  } satisfies RowOf<"missions">;
  checkIn({ name: "mission_type", value: row.mission_type }, MISSION_TYPES, report);
  checkIn({ name: "status", value: row.status }, STATUSES, report);
  checkIn({ name: "confidence", value: row.confidence }, CONFIDENCE, report);
  if (row.verified_at !== NONE && !ISO_DATE.test(row.verified_at)) {
    report.add("bad verified_at");
  }
  return row;
}

/**
 * Reads one source's file, data/missions/<SOURCE>.json.
 * @param step The loader and report.
 * @param sourceId The source whose file to read.
 * @param firstId The sequence number of the file's first mission.
 * @returns The file's mission and evidence rows.
 */
function readSourceFile(step: Step, sourceId: string, firstId: number): MissionRows {
  const path = `data/missions/${sourceId}.json`;
  const file = scoped(step.report, path);
  const root = asFields(step.load(path), file);
  if (root["source_id"] !== sourceId) {
    file.add(`source_id is ${String(root["source_id"])}`);
  }
  const rows: MissionRows = { evidence: [], missions: [] };
  for (const value of asList(root["missions"], file)) {
    const fields = asFields(value, file);
    const report = scoped(file, `${String(fields["city_id"])} ${String(fields["mission_type"])}`);
    const id = firstId + rows.missions.length;
    rows.missions.push(missionRow(fields, { id, sourceId }, report));
    for (const entry of asList(fields["evidence"] ?? [], report)) {
      rows.evidence.push(evidenceRow(entry, id, report));
    }
  }
  return rows;
}

/**
 * Reports missions in unknown cities, and the same source, city and type held twice.
 * @param missions All mission rows.
 * @param cityIds Every known city id.
 * @param report Where to record problems.
 */
function checkMissionKeys(
  missions: readonly RowOf<"missions">[],
  cityIds: ReadonlySet<string>,
  report: Report,
): void {
  const seen = new Set<string>();
  for (const mission of missions) {
    const where = scoped(
      report,
      `data/missions/${String(mission["source_id"])}.json ${String(mission["city_id"])}`,
    );
    if (!cityIds.has(String(mission["city_id"]))) {
      where.add("unknown city");
    }
    const key = `${String(mission["source_id"])}|${String(mission["city_id"])}|${String(mission["mission_type"])}`;
    if (seen.has(key)) {
      where.add(`duplicate ${String(mission["mission_type"])}`);
    }
    seen.add(key);
  }
}

/**
 * Reads every source's missions file, in source order.
 * @param step The loader and report.
 * @param reference The reference rows to check against.
 * @returns Mission and evidence rows.
 */
function readMissions(step: Step, reference: Reference): MissionRows {
  const missions: RowOf<"missions">[] = [];
  const evidence: RowOf<"mission_evidence">[] = [];
  for (const source of reference.sources) {
    const rows = readSourceFile(step, String(source["id"]), missions.length + 1);
    missions.push(...rows.missions);
    evidence.push(...rows.evidence);
  }
  checkMissionKeys(
    missions,
    new Set(reference.cities.map((city) => String(city["id"]))),
    step.report,
  );
  return { evidence, missions };
}

export { readMissions };
