import type { Correction } from "./correction.ts";

/** The email a correction becomes. */
interface CorrectionEmail {
  readonly subject: string;
  readonly text: string;
}

/**
 * Words the subject says about the topic.
 * @param correction The correction.
 * @returns The phrase.
 */
function topicPhrase(correction: Correction): string {
  if (correction.topic === "map-location") {
    return `Map location: ${correction.sourceId} ${correction.missionType} in ${correction.cityId}`;
  }
  return "Correction";
}

/**
 * Writes a correction as a plain-text email. The sender's words are passed through as text,
 * never as markup. The form asks for no address, so a correction cannot be answered by email.
 * @param correction The checked correction; a map location must already have been matched
 * against the public data, as the email says it was.
 * @returns The subject and the body.
 */
function correctionEmail(correction: Correction): CorrectionEmail {
  const lines = [
    `Name: ${correction.name || "(no name given)"}`,
    `Topic: ${correction.topic}`,
    ...(correction.topic === "map-location"
      ? [
          `Source: ${correction.sourceId}`,
          `City: ${correction.cityId}`,
          `Mission type: ${correction.missionType}`,
          "(Source, city and type match a diplomatic mission the site shows.)",
        ]
      : []),
    `Evidence: ${correction.evidence || "(none given)"}`,
    "",
    correction.message,
  ];
  return {
    subject: `[Missions map] ${topicPhrase(correction)}`,
    text: lines.join("\n"),
  };
}

export { correctionEmail };
