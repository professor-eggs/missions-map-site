-- Migration number: 0004 	 A city's row label, taken from an organisation it hosts.
--
-- The matrix labels the New York row "United Nations" instead of its country
-- (1 December 2026). The label is the organisation's own name,
-- so renaming the organisation renames the label; it is never free text.
-- NULL for most cities, which show their country.

ALTER TABLE cities ADD COLUMN label_organization_id TEXT REFERENCES organizations (id);
