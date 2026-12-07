/*
 * Missions that verification ruled out (non-resident, honorary, closed and so on). They are kept
 * with their evidence so that later runs do not add them again. They are never displayed.
 */
import { asFields, asList, optionalText, scoped, text } from "./fields.ts";
import { NONE } from "./none.ts";
import { cityId } from "./slug.ts";
import type { Fields, Reference, Report, RowOf, SqlValue, Step } from "./types.ts";
import {
  CLAIM_ORIGINS,
  CLAIM_REASONS,
  EVIDENCE_KINDS,
  ISO_DATE,
  MISSION_TYPES,
  STILL_HELD_REASONS,
  WEB_URL,
} from "./vocabulary.ts";

const PATH = "data/rejected-claims.json";

/** Rejected claims and their evidence. */
interface ClaimRows {
  readonly claims: RowOf<"rejected_claims">[];
  readonly evidence: RowOf<"rejected_claim_evidence">[];
}

/** A claim's own fields, read once. */
interface Claim {
  /** The date the claim was last checked, when the data gives it (the public copy does). */
  readonly checked_at: SqlValue;
  readonly city_name: string;
  readonly claimed_type: SqlValue;
  readonly country_iso3: string;
  readonly google_place_id: SqlValue;
  readonly note: SqlValue;
  readonly origin: string;
  readonly reason: string;
  readonly source_id: string;
}

/** What each claim is checked against, and where to report. */
interface ClaimContext {
  readonly reference: Reference;
  readonly held: ReadonlySet<string>;
  readonly report: Report;
}

/**
 * Reads one evidence entry of a claim.
 * @param value The raw entry.
 * @param claimId The claim it supports.
 * @param report Where to record problems.
 * @returns The evidence row.
 */
function claimEvidenceRow(
  value: unknown,
  claimId: number,
  report: Report,
): RowOf<"rejected_claim_evidence"> {
  const fields = asFields(value, report);
  const row = {
    checked_at: optionalText(fields, "checked_at", report),
    claim_id: claimId,
    kind: text(fields, "kind", report),
    note: optionalText(fields, "note", report),
    url: optionalText(fields, "url", report),
  } satisfies RowOf<"rejected_claim_evidence">;
  if (!EVIDENCE_KINDS.has(row.kind)) {
    report.add(`bad evidence kind ${row.kind}`);
  }
  if (row.url === NONE || !WEB_URL.test(row.url)) {
    report.add(`evidence url must be http(s): ${String(row.url)}`);
  }
  if (row.checked_at === NONE || !ISO_DATE.test(row.checked_at)) {
    report.add("evidence needs checked_at");
  }
  return row;
}

/**
 * Reads a claim's own fields.
 * @param fields The raw claim.
 * @param report Where to record problems.
 * @returns The claim.
 */
function readClaimFields(fields: Fields, report: Report): Claim {
  return {
    checked_at: optionalText(fields, "checked_at", report),
    city_name: text(fields, "city_name", report),
    claimed_type: optionalText(fields, "claimed_type", report),
    country_iso3: text(fields, "country_iso3", report),
    google_place_id: optionalText(fields, "google_place_id", report),
    note: optionalText(fields, "note", report),
    origin: text(fields, "origin", report),
    reason: text(fields, "reason", report),
    source_id: text(fields, "source_id", report),
  };
}

/**
 * Checks a claim's enumerated fields.
 * @param claim The claim.
 * @param reference Known sources and countries.
 * @param report Where to record problems.
 */
function checkClaim(claim: Claim, reference: Reference, report: Report): void {
  if (!reference.sources.some((source) => source["id"] === claim.source_id)) {
    report.add("unknown source");
  }
  if (!reference.iso2ByIso3.has(claim.country_iso3)) {
    report.add("unknown country");
  }
  if (claim.claimed_type !== NONE && !MISSION_TYPES.has(String(claim.claimed_type))) {
    report.add("bad claimed_type");
  }
  if (!CLAIM_ORIGINS.has(claim.origin)) {
    report.add(`bad origin ${claim.origin}`);
  }
  if (!CLAIM_REASONS.has(claim.reason)) {
    report.add(`bad reason ${claim.reason}`);
  }
}

/**
 * Finds the known city a claim names, if there is one in the claimed country.
 * @param claim The claim.
 * @param reference Known countries and cities.
 * @returns The city id, or NONE.
 */
function claimCity(claim: Claim, reference: Reference): SqlValue {
  const iso2 = reference.iso2ByIso3.get(claim.country_iso3) ?? "";
  const guess = cityId(iso2, claim.city_name);
  return iso2 !== "" && reference.countryOfCity.get(guess) === claim.country_iso3 ? guess : NONE;
}

/**
 * When a claim was last checked: the latest of its own date, when the data gives one (the public
 * copy does, because private evidence is left out of it), and its evidence dates. The export
 * computes the same date, so a seed built from either repository agrees.
 * @param claim The claim.
 * @param evidence Its evidence rows.
 * @param report Where to record problems.
 * @returns The date, or NONE.
 */
function claimCheckedAt(
  claim: Claim,
  evidence: readonly RowOf<"rejected_claim_evidence">[],
  report: Report,
): SqlValue {
  if (claim.checked_at !== NONE && !ISO_DATE.test(String(claim.checked_at))) {
    report.add("checked_at must be a date (YYYY-MM-DD)");
  }
  const dates = [claim.checked_at, ...evidence.map((row) => row["checked_at"])].filter(
    (date) => typeof date === "string",
  );
  return dates.toSorted().at(-1) ?? NONE;
}

/**
 * Reads one claim and its evidence.
 * @param fields The raw claim.
 * @param id The claim's sequence number.
 * @param context What the claim is checked against, and where to report.
 * @returns The claim row and its evidence rows.
 */
function readClaim(
  fields: Fields,
  id: number,
  context: ClaimContext,
): { claim: RowOf<"rejected_claims">; evidence: readonly RowOf<"rejected_claim_evidence">[] } {
  const { report } = context;
  const claim = readClaimFields(fields, report);
  checkClaim(claim, context.reference, report);
  const entries = asList(fields["evidence"] ?? [], report);
  if (entries.length === 0) {
    report.add("needs evidence");
  }
  const evidence = entries.map((entry) => claimEvidenceRow(entry, id, report));
  const city = claimCity(claim, context.reference);
  // A ruled-out claim may share a city with a held mission only if the mission moved or was restructured.
  if (
    city !== NONE &&
    context.held.has(`${claim.source_id}|${String(city)}`) &&
    !STILL_HELD_REASONS.has(claim.reason)
  ) {
    report.add(`rejected, but a mission is held in ${String(city)}`);
  }
  return {
    claim: { ...claim, checked_at: claimCheckedAt(claim, evidence, report), city_id: city, id },
    evidence,
  };
}

/**
 * The duplicate-detection key of a claim. A missing and a null claimed_type are the same (NULL).
 * @param where The claim's source, country and city.
 * @param fields The raw claim.
 * @returns The key.
 */
function claimKey(where: string, fields: Fields): string {
  const claimedType = fields["claimed_type"];
  return `${where}|${typeof claimedType === "string" ? claimedType : ""}`;
}

/**
 * Reads data/rejected-claims.json.
 * @param step The loader and report.
 * @param reference Known sources, countries and cities.
 * @param missions Held missions, so that a claim cannot be both held and ruled out.
 * @returns Claim and evidence rows.
 */
function readRejected(
  step: Step,
  reference: Reference,
  missions: readonly RowOf<"missions">[],
): ClaimRows {
  const held = new Set(
    missions.map((row) => `${String(row["source_id"])}|${String(row["city_id"])}`),
  );
  const rows: ClaimRows = { claims: [], evidence: [] };
  const keys = new Set<string>();
  const file = scoped(step.report, PATH);
  for (const value of asList(step.load(PATH), file)) {
    const fields = asFields(value, file);
    const where = [fields["source_id"], fields["country_iso3"], fields["city_name"]]
      .map(String)
      .join(" ");
    const key = claimKey(where, fields);
    if (keys.has(key)) {
      file.add(`${where}: duplicate claim`);
    }
    keys.add(key);
    const { claim, evidence } = readClaim(fields, rows.claims.length + 1, {
      held,
      reference,
      report: scoped(file, where),
    });
    rows.claims.push(claim);
    rows.evidence.push(...evidence);
  }
  return rows;
}

export { readRejected };
