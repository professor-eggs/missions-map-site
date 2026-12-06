/*
 * What the corrections form and the Worker must agree on: where the form posts, the fields it
 * sends, and the Turnstile action its widget is drawn with. Both sides import these, so a
 * rename on one side cannot silently break the other.
 */

/** The fields the visitor types, and so the fields a problem can name. */
const CORRECTION_FIELDS = ["message", "evidence", "name"] as const;

/** A field the visitor types. */
type CorrectionField = (typeof CORRECTION_FIELDS)[number];

/** Where the form posts a correction; the Worker answers it. */
const CORRECTIONS_PATH = "/api/corrections";

/** The Turnstile action the form's widget is drawn with, which the Worker requires of a token. */
const TURNSTILE_ACTION = "correction";

/** The posted field that carries the spam check's token. */
const TOKEN_FIELD = "turnstileToken";

/**
 * The Worker's `error` text for the refusals the form words on their own: a spam check that did
 * not pass, a map location the site no longer shows, and too many sends in a short time. Any
 * other refusal reads as not sent.
 */
const REFUSALS = {
  tooMany: "Too many corrections",
  unknownMission: "Unknown mission",
  unverified: "Verification failed",
} as const;

export type { CorrectionField };
export { CORRECTION_FIELDS, CORRECTIONS_PATH, REFUSALS, TOKEN_FIELD, TURNSTILE_ACTION };
