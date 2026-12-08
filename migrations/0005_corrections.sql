-- Migration number: 0005 	 Suggested corrections sent through the site's form.
--
-- The form stores each correction here instead of emailing it (8 December 2026). Read them with
-- `node cli/main.ts db corrections --remote`.
--
-- This table is private: no public route, export or agent tool reads it, and seed/seed.sql never
-- touches it, so seeding keeps every correction. It has no foreign keys to the reference tables
-- for the same reason: seeding deletes and re-inserts those, and a correction may name a mission
-- that later changes. No visitor address is stored.
-- topic is 'general' or 'map-location'; source_id, city_id and mission_type are '' for a general
-- correction. A map-location row is stored only after its source, city and type were matched to a
-- diplomatic mission the site showed at that moment. status is 'new' until the correction is
-- dealt with, then 'done'.

CREATE TABLE corrections (
  id INTEGER PRIMARY KEY,
  received_at TEXT NOT NULL,
  topic TEXT NOT NULL CHECK (topic IN ('general', 'map-location')),
  source_id TEXT NOT NULL,
  city_id TEXT NOT NULL,
  mission_type TEXT NOT NULL,
  message TEXT NOT NULL,
  evidence TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'done'))
);
