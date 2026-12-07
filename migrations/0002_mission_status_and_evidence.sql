-- Migration number: 0002 	 Mission status, confidence, Google place ids, joint missions, evidence.
--
-- Verification run 1 (2026-11-30) showed missions open and close, Google's own
-- open/closed flag is unreliable, and the OECS "missions" in Brussels and Rabat
-- are member states' embassies sharing premises. Consulates are stored but the
-- display views leave them out for now.

ALTER TABLE missions ADD COLUMN status TEXT NOT NULL DEFAULT 'active'
  CHECK (status IN ('active', 'temporarily_closed', 'closed'));

ALTER TABLE missions ADD COLUMN confidence TEXT NOT NULL DEFAULT 'unconfirmed'
  CHECK (confidence IN ('confirmed', 'likely', 'unconfirmed'));

-- Google's terms allow keeping place ids indefinitely (refresh after ~12 months).
-- Google coordinates must not be stored.
ALTER TABLE missions ADD COLUMN google_place_id TEXT;

ALTER TABLE missions ADD COLUMN verified_at TEXT
  CHECK (verified_at IS NULL OR verified_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]');

-- Shared premises, e.g. 'oecs-rabat': each member state's embassy is its own row.
ALTER TABLE missions ADD COLUMN joint_mission TEXT;

CREATE INDEX missions_joint_idx ON missions (joint_mission) WHERE joint_mission IS NOT NULL;

CREATE TABLE mission_evidence (
  id          INTEGER PRIMARY KEY,
  mission_id  INTEGER NOT NULL REFERENCES missions (id) ON DELETE CASCADE,
  url         TEXT NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN (
                'scan', 'ministry_list', 'host_list', 'news', 'google', 'wikidata', 'other'
              )),
  note        TEXT,
  checked_at  TEXT NOT NULL
);

CREATE INDEX mission_evidence_mission_idx ON mission_evidence (mission_id);

DROP VIEW mission_presence;

-- Every active mission, consulates included. Not displayed yet.
CREATE VIEW mission_presence_all AS
SELECT
  r.sort_order      AS region_order,
  r.name            AS region,
  co.iso3           AS country_iso3,
  co.name           AS country,
  ci.id             AS city_id,
  ci.name           AS city,
  ci.lat,
  ci.lng,
  ci.is_capital,
  s.id              AS source_id,
  s.short_name      AS source,
  s.sort_order      AS source_order,
  group_concat(DISTINCT m.mission_type) AS mission_types,
  group_concat(DISTINCT m.joint_mission) AS joint_missions,
  min(CASE m.confidence WHEN 'confirmed' THEN 1 WHEN 'likely' THEN 2 ELSE 3 END) AS best_confidence
FROM missions m
JOIN source_states s ON s.id = m.source_id
JOIN cities ci ON ci.id = m.city_id
JOIN countries co ON co.iso3 = ci.country_iso3
JOIN regions r ON r.id = co.region_id
WHERE m.status = 'active'
GROUP BY s.id, ci.id;

-- What the matrix and map show: active embassy-level missions, no consulates.
CREATE VIEW mission_presence AS
SELECT
  r.sort_order      AS region_order,
  r.name            AS region,
  co.iso3           AS country_iso3,
  co.name           AS country,
  ci.id             AS city_id,
  ci.name           AS city,
  ci.lat,
  ci.lng,
  ci.is_capital,
  s.id              AS source_id,
  s.short_name      AS source,
  s.sort_order      AS source_order,
  group_concat(DISTINCT m.mission_type) AS mission_types,
  group_concat(DISTINCT m.joint_mission) AS joint_missions,
  min(CASE m.confidence WHEN 'confirmed' THEN 1 WHEN 'likely' THEN 2 ELSE 3 END) AS best_confidence
FROM missions m
JOIN source_states s ON s.id = m.source_id
JOIN cities ci ON ci.id = m.city_id
JOIN countries co ON co.iso3 = ci.country_iso3
JOIN regions r ON r.id = co.region_id
WHERE m.status = 'active'
  AND m.mission_type NOT IN ('consulate_general', 'consulate')
GROUP BY s.id, ci.id;
