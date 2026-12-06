/**
 * The queries the atlas is read with: the only SQL outside migrations. Each one returns the
 * full set, including hidden missions, because the domain's publishAtlas decides what is shown.
 * A city's label is the name of the organisation it names, and only when that organisation has
 * a location in the city (org_locations); otherwise the label is missing and parsing says so.
 */
const ATLAS_QUERIES = {
  cities: `SELECT ci.id, ci.name, ci.country_iso3, co.name AS country_name, co.region_id,
      ci.lat, ci.lng, ci.label_organization_id, o.name AS label
    FROM cities ci
    JOIN countries co ON co.iso3 = ci.country_iso3
    LEFT JOIN org_locations ol
      ON ol.organization_id = ci.label_organization_id AND ol.city_id = ci.id
    LEFT JOIN organizations o ON o.id = ol.organization_id
    WHERE ci.id IN (SELECT city_id FROM missions)`,
  missions: `SELECT source_id, city_id, mission_type, status, google_place_id, joint_mission
    FROM missions`,
  regions: "SELECT id, name, sort_order FROM regions",
  // A state's capital is the country's one is_capital city; organisations have none.
  sources: `SELECT s.id, s.name, s.short_name, s.kind, s.sort_order,
      cap.name AS capital_name, cap.lat AS capital_lat, cap.lng AS capital_lng
    FROM source_states s
    LEFT JOIN cities cap ON cap.country_iso3 = s.country_iso3 AND cap.is_capital = 1`,
  // Per type and status, so the date can be taken from displayed missions only.
  updatedOn: `SELECT mission_type, status, max(verified_at) AS updated_on
    FROM missions GROUP BY mission_type, status`,
} as const;

export { ATLAS_QUERIES };
