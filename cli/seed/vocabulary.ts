/** Allowed values for the enumerated columns. They mirror the CHECK constraints in migrations/. */
const MISSION_TYPES: ReadonlySet<string> = new Set([
  "unspecified",
  "embassy",
  "high_commission",
  "permanent_mission",
  "consulate_general",
  "consulate",
  "other",
]);
const STATUSES: ReadonlySet<string> = new Set(["active", "temporarily_closed", "closed"]);
const CONFIDENCE: ReadonlySet<string> = new Set(["confirmed", "likely", "unconfirmed"]);
const EVIDENCE_KINDS: ReadonlySet<string> = new Set([
  "scan",
  "ministry_list",
  "host_list",
  "news",
  "google",
  "wikidata",
  "other",
]);
const CLAIM_ORIGINS: ReadonlySet<string> = new Set(["scan", "verification", "google"]);
const CLAIM_REASONS: ReadonlySet<string> = new Set([
  "non_resident",
  "honorary",
  "closed",
  "not_a_mission",
  "moved",
  "restructured",
  "unclear",
]);
/** Reasons under which a ruled-out claim may coexist with a held mission in the same city. */
const STILL_HELD_REASONS: ReadonlySet<string> = new Set(["moved", "restructured"]);
const ORG_ROLES: ReadonlySet<string> = new Set(["headquarters", "office"]);
const SOURCE_KINDS: ReadonlySet<string> = new Set(["state", "organization"]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/u;
const WEB_URL = /^https?:\/\//u;

export {
  CLAIM_ORIGINS,
  CLAIM_REASONS,
  CONFIDENCE,
  EVIDENCE_KINDS,
  ISO_DATE,
  MISSION_TYPES,
  ORG_ROLES,
  SOURCE_KINDS,
  STATUSES,
  STILL_HELD_REASONS,
  WEB_URL,
};
