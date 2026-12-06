-- Migration number: 0001 	 Initial schema for CARICOM missions.
--
-- A mission is a resident presence of a source (a CARICOM state, or the
-- OECS) in a host city. Organisations are attributes of cities: the UN sits
-- in New York and Geneva, so a mission in Geneva can be read as "near the UN".

-- Display groupings used for the matrix and the map, in display order.
CREATE TABLE regions (
  id          TEXT PRIMARY KEY,              -- 'caribbean'
  name        TEXT NOT NULL UNIQUE,          -- 'Caribbean'
  sort_order  INTEGER NOT NULL UNIQUE
);

CREATE TABLE countries (
  iso3           TEXT PRIMARY KEY CHECK (length(iso3) = 3),  -- 'JAM' (XKX for Kosovo)
  iso2           TEXT NOT NULL UNIQUE CHECK (length(iso2) = 2),
  name           TEXT NOT NULL UNIQUE,                       -- short display name
  official_name  TEXT,
  region_id      TEXT NOT NULL REFERENCES regions (id),
  un_region      TEXT,                                       -- 'Americas'
  un_subregion   TEXT,                                       -- 'Caribbean'
  un_member      INTEGER NOT NULL DEFAULT 1 CHECK (un_member IN (0, 1))
);

CREATE INDEX countries_region_idx ON countries (region_id);

CREATE TABLE cities (
  id            TEXT PRIMARY KEY,           -- '<iso2>-<slug>', e.g. 'us-new-york'
  country_iso3  TEXT NOT NULL REFERENCES countries (iso3),
  name          TEXT NOT NULL,
  lat           REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng           REAL NOT NULL CHECK (lng BETWEEN -180 AND 180),
  is_capital    INTEGER NOT NULL DEFAULT 0 CHECK (is_capital IN (0, 1)),
  notes         TEXT,
  UNIQUE (country_iso3, name)
);

CREATE INDEX cities_country_idx ON cities (country_iso3);
-- At most one official capital per country.
CREATE UNIQUE INDEX cities_one_capital_idx ON cities (country_iso3) WHERE is_capital = 1;

CREATE TABLE organizations (
  id         TEXT PRIMARY KEY,              -- 'un', 'oas', 'oecs'
  acronym    TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL UNIQUE,
  website    TEXT
);

-- Where an organisation sits. Many-to-many: the UN is in New York and Geneva.
CREATE TABLE org_locations (
  organization_id  TEXT NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  city_id          TEXT NOT NULL REFERENCES cities (id) ON DELETE CASCADE,
  role             TEXT NOT NULL DEFAULT 'office'
                   CHECK (role IN ('headquarters', 'office')),
  PRIMARY KEY (organization_id, city_id)
);

CREATE INDEX org_locations_city_idx ON org_locations (city_id);

-- Who sends missions: the 14 independent CARICOM states plus the OECS.
-- Montserrat is not a source (no missions of its own).
CREATE TABLE source_states (
  id               TEXT PRIMARY KEY,         -- ISO3 for states ('JAM'), 'OECS' for the OECS
  name             TEXT NOT NULL UNIQUE,
  short_name       TEXT NOT NULL UNIQUE,     -- matrix column header, e.g. 'SVG'
  kind             TEXT NOT NULL CHECK (kind IN ('state', 'organization')),
  country_iso3     TEXT REFERENCES countries (iso3),          -- set for states
  organization_id  TEXT REFERENCES organizations (id),        -- set for the OECS
  sort_order       INTEGER NOT NULL UNIQUE,
  CHECK (
    (kind = 'state' AND country_iso3 IS NOT NULL AND organization_id IS NULL)
    OR (kind = 'organization' AND organization_id IS NOT NULL AND country_iso3 IS NULL)
  )
);

-- Resident missions only. mission_type stays 'unspecified' until the data
-- separates embassies, high commissions, permanent missions and consulates.
CREATE TABLE missions (
  id            INTEGER PRIMARY KEY,
  source_id     TEXT NOT NULL REFERENCES source_states (id),
  city_id       TEXT NOT NULL REFERENCES cities (id),
  mission_type  TEXT NOT NULL DEFAULT 'unspecified'
                CHECK (mission_type IN (
                  'unspecified', 'embassy', 'high_commission',
                  'permanent_mission', 'consulate_general', 'consulate', 'other'
                )),
  source_ref    TEXT,                       -- where the row came from, e.g. the scan line
  notes         TEXT,
  UNIQUE (source_id, city_id, mission_type)
);

CREATE INDEX missions_city_idx ON missions (city_id);

-- One row per (source, city) with names resolved: the shape the matrix and
-- map read from.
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
  group_concat(DISTINCT m.mission_type) AS mission_types
FROM missions m
JOIN source_states s ON s.id = m.source_id
JOIN cities ci ON ci.id = m.city_id
JOIN countries co ON co.iso3 = ci.country_iso3
JOIN regions r ON r.id = co.region_id
GROUP BY s.id, ci.id;
