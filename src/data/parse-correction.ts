import { CORRECTION_LIMITS as LIMITS } from "@/domain/correction-limits.ts";
import type { Correction, CorrectionField } from "@/domain/correction.ts";
import { displayedMissionType } from "@/domain/displayed-mission-types.ts";
import { ID_FORMATS } from "@/domain/id-formats.ts";

/** The longest source or city id the Worker takes; real ids are far shorter. */
const MAX_ID_LENGTH = 100;
/**
 * Invisible format characters a name or message does not keep: every format character (the
 * bidirectional embeddings, overrides and isolates, zero-width space, byte order mark, word
 * joiner, tag characters and the like) except the zero-width joiners and the direction marks
 * (U+200C to U+200F, U+061C), which some scripts need and which cannot hide or reorder a line.
 * They are dropped rather than refused, since a visitor cannot see them to take them out (they
 * come with pasted text).
 */
const INVISIBLE = /(?![\u200C-\u200F\u061C])\p{Cf}/gu;
/** Control characters other than tab and line feed, which a message does not keep either. */
const CONTROL_IN_MESSAGE = /(?![\t\n])\p{Cc}/gu;
/** Line breaks in any form (CR LF, CR, next line, and the Unicode line and paragraph separators). */
const LINE_BREAKS = /\r\n?|[\u0085\u2028\u2029]/gu;
/**
 * What a name may not hold once invisible characters are dropped: control characters and line
 * or paragraph separators, which could break a stored correction's lines when it is listed, and
 * angle brackets, so a name cannot pass itself off as an address ("Ministry <x@else.example>").
 */
const NOT_IN_NAME = /[\p{Cc}\u2028\u2029<>]/u;
/**
 * Anything that could break, hide or reorder a line of a listed correction: control characters
 * (the URL parser strips tabs and newlines, so a link could otherwise carry them), whitespace,
 * line and paragraph separators, and every format character.
 */
const NOT_IN_LINK = /[\p{Cc}\s\p{Cf}\u2028\u2029]/u;

/** What was wrong: the field to fix (empty when it is not one the visitor types) and why. */
interface Problem {
  readonly field: CorrectionField | "";
  readonly problem: string;
}

/** A correction, or why the form's data was refused. */
type Parsed =
  | { readonly ok: true; readonly correction: Correction }
  | ({ readonly ok: false } & Problem);

/**
 * A field as trimmed text, or empty when absent or not text.
 * @param body The posted object.
 * @param key The field.
 * @returns The text.
 */
function textField(body: ReadonlyMap<string, unknown>, key: string): string {
  const value = body.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * The name as it is stored: invisible characters dropped, then trimmed.
 * @param body The posted object.
 * @returns The name.
 */
function nameField(body: ReadonlyMap<string, unknown>): string {
  return textField(body, "name").replaceAll(INVISIBLE, "").trim();
}

/**
 * The message as it is stored: line breaks made plain, invisible and control
 * characters dropped, then trimmed.
 * @param body The posted object.
 * @returns The message.
 */
function messageField(body: ReadonlyMap<string, unknown>): string {
  return textField(body, "message")
    .replaceAll(LINE_BREAKS, "\n")
    .replaceAll(INVISIBLE, "")
    .replaceAll(CONTROL_IN_MESSAGE, "")
    .trim();
}

/**
 * Whether text is an http or https address.
 * @param text The text.
 * @returns True for a web address.
 */
function isWebAddress(text: string): boolean {
  return URL.canParse(text) && ["http:", "https:"].includes(new URL(text).protocol);
}

/**
 * Whether text is a link a listed correction can show on one line: a web address within the limit,
 * with nothing that could break or reorder the line.
 * @param text The text.
 * @returns True for a good link.
 */
function isEvidenceLink(text: string): boolean {
  return text.length <= LIMITS.evidence && !NOT_IN_LINK.test(text) && isWebAddress(text);
}

/**
 * Whether text is a source or city id in the form the data's ids take.
 * @param text The text.
 * @param kind Which id.
 * @returns True for a well-formed id.
 */
function isId(text: string, kind: "source" | "city"): boolean {
  return text.length <= MAX_ID_LENGTH && ID_FORMATS[kind].test(text);
}

/**
 * Whether a map-location correction names one diplomatic mission: a source and a city in the
 * data's id forms, and a mission type the site shows.
 * @param correction The correction.
 * @returns True when all three are good.
 */
function namesOneMission(correction: Correction): boolean {
  return (
    isId(correction.sourceId, "source") &&
    isId(correction.cityId, "city") &&
    correction.missionType !== ""
  );
}

/**
 * The first problem with a correction's fields, if any.
 * @param correction The fields.
 * @returns The problem, with no text when there is none.
 */
function problemOf(correction: Correction): Problem {
  const checks: readonly (readonly [boolean, CorrectionField | "", string])[] = [
    [correction.message === "", "message", "message is required"],
    [correction.message.length > LIMITS.message, "message", "message is too long"],
    [
      correction.name.length > LIMITS.name || NOT_IN_NAME.test(correction.name),
      "name",
      "name is not valid",
    ],
    [
      correction.evidence !== "" && !isEvidenceLink(correction.evidence),
      "evidence",
      "evidence is not a web address",
    ],
    [
      correction.topic === "map-location" && !namesOneMission(correction),
      "",
      "map location must name a source, a city and a displayed mission type",
    ],
  ];
  const found = checks.find(([failed]) => failed);
  return found ? { field: found[1], problem: found[2] } : { field: "", problem: "" };
}

/** What a correction is about: its topic, and for a map location which mission. */
type About = Pick<Correction, "topic" | "sourceId" | "cityId" | "missionType">;

/**
 * What a posted correction is about. A map-location correction must name its source, city and
 * mission type; a general one names none, so ids posted with it are dropped rather than passed
 * on unchecked.
 * @param fields The posted fields.
 * @returns The topic and, for a map location, the mission.
 */
function aboutOf(fields: ReadonlyMap<string, unknown>): About {
  if (textField(fields, "topic") !== "map-location") {
    return { cityId: "", missionType: "", sourceId: "", topic: "general" };
  }
  return {
    cityId: textField(fields, "cityId"),
    missionType: displayedMissionType(textField(fields, "missionType")),
    sourceId: textField(fields, "sourceId"),
    topic: "map-location",
  };
}

/**
 * Checks the form's posted JSON at the boundary and turns it into a correction.
 * @param body The parsed request body.
 * @returns The correction, or the first problem and the field it is in.
 */
function parseCorrection(body: unknown): Parsed {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { field: "", ok: false, problem: "body must be an object" };
  }
  const fields: ReadonlyMap<string, unknown> = new Map(Object.entries(body));
  const correction: Correction = {
    ...aboutOf(fields),
    evidence: textField(fields, "evidence"),
    message: messageField(fields),
    name: nameField(fields),
  };
  const found = problemOf(correction);
  return found.problem === "" ? { correction, ok: true } : { ...found, ok: false };
}

export { parseCorrection };
