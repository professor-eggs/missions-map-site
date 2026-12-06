import type { DisplayedMissionType } from "./displayed-mission-types.ts";

/** What a correction is about: a map location from a city card, or anything else. */
type CorrectionTopic = "map-location" | "general";

/**
 * A suggested correction sent from the corrections page's form. Every field is checked text; the
 * optional ones are empty when left blank.
 */
interface Correction {
  readonly topic: CorrectionTopic;
  /** The source's id ("JAM", "OECS") when the form was opened from a city card, else empty. */
  readonly sourceId: string;
  /** The city's id ("ca-ottawa") when the form was opened from a city card, else empty. */
  readonly cityId: string;
  /**
   * Which of the source's diplomatic missions in that city, since a country can keep more than
   * one there (an embassy and a permanent mission); empty for a general correction.
   */
  readonly missionType: DisplayedMissionType | "";
  /** What is wrong or missing, in the sender's words. */
  readonly message: string;
  /** A link backing the correction, such as a foreign ministry page, or empty. */
  readonly evidence: string;
  readonly name: string;
}

export type { Correction };
export type { CorrectionField } from "./correction-contract.ts";
