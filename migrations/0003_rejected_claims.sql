-- Migration number: 0003 	 Rejected claims, and drop the unused missions.source_ref.
--
-- Verification (2026-11-30) ruled out missions that the original scan listed
-- or that Google Places suggested: non-resident accreditations, honorary
-- consuls, closed posts, mislabelled places. A rejected claim keeps that
-- finding and its evidence, so later runs don't re-add the same thing.
-- A rejected claim is never shown on the map or matrix.

-- Provenance now lives in mission_evidence; source_ref was always NULL.
ALTER TABLE missions DROP COLUMN source_ref;

CREATE TABLE rejected_claims (
  id              INTEGER PRIMARY KEY,
  source_id       TEXT NOT NULL REFERENCES source_states (id),
  country_iso3    TEXT NOT NULL REFERENCES countries (iso3),
  -- The city as claimed. city_id is set only when the city is in our table.
  city_name       TEXT NOT NULL,
  city_id         TEXT REFERENCES cities (id),
  -- The type as claimed (the scan's entry, or what Google's place name says),
  -- not what verification found: an "Embassy of Jamaica" pin that is an
  -- honorary consulate is claimed_type 'embassy', reason 'honorary'.
  claimed_type    TEXT CHECK (claimed_type IS NULL OR claimed_type IN (
                    'unspecified', 'embassy', 'high_commission',
                    'permanent_mission', 'consulate_general', 'consulate', 'other'
                  )),
  -- Where the claim came from.
  origin          TEXT NOT NULL CHECK (origin IN ('scan', 'verification', 'google')),
  reason          TEXT NOT NULL CHECK (reason IN (
                    'non_resident',   -- accredited from another city
                    'honorary',       -- honorary consul, not a resident mission
                    'closed',         -- existed, now closed
                    'not_a_mission',  -- the place is something else (wrong country, private office)
                    'moved',          -- the mission is real but in another city
                    'restructured',   -- held under different rows (e.g. OECS joint missions)
                    'unclear'         -- no evidence either way; not added
                  )),
  google_place_id TEXT,
  note            TEXT,
  checked_at      TEXT NOT NULL CHECK (checked_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);

CREATE INDEX rejected_claims_pair_idx ON rejected_claims (source_id, country_iso3);

CREATE TABLE rejected_claim_evidence (
  id          INTEGER PRIMARY KEY,
  claim_id    INTEGER NOT NULL REFERENCES rejected_claims (id) ON DELETE CASCADE,
  url         TEXT NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN (
                'scan', 'ministry_list', 'host_list', 'news', 'google', 'wikidata', 'other'
              )),
  note        TEXT,
  checked_at  TEXT NOT NULL CHECK (checked_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);

CREATE INDEX rejected_claim_evidence_claim_idx ON rejected_claim_evidence (claim_id);
