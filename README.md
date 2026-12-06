# CARICOM Missions Map

Where the CARICOM states keep resident diplomatic missions around the world.
The database is Cloudflare D1 (SQLite). The maps and the website are views of it.

## Quick start (local, no Cloudflare account needed)

```sh
npm install
npm run db:reset:local     # apply migrations, then load seed/seed.sql
npx wrangler d1 execute missions-map --local --command "SELECT * FROM mission_presence LIMIT 5"
```

Wrangler keeps local data per `database_id`. If your local database looks empty after
pulling a change to `wrangler.jsonc`, run `npm run db:reset:local`.

## Layout

| Path                              | What it is                                                                                                                                            |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `migrations/`                     | D1 schema migrations, applied in order by `wrangler d1 migrations apply`.                                                                             |
| `data/missions/<SOURCE>.json`     | **Source of truth for missions.** One file per source: city, type, status, confidence, Google place id, evidence.                                     |
| `data/caricom-diplomatic-scan.md` | The original scan, verbatim. Kept for history; the mission files started from it.                                                                     |
| `data/countries.json`             | 202 countries and territories (193 UN members, Holy See, Palestine, Kosovo, Taiwan, and five territories that host missions) with region and capital. |
| `data/extra-cities.json`          | Host cities that are not capitals (New York, Geneva, Toronto, Miami, Dakhla and so on).                                                               |
| `data/organizations.json`         | International organisations and the cities they sit in.                                                                                               |
| `data/source-states.json`         | The 14 CARICOM states plus the OECS.                                                                                                                  |
| `data/rejected-claims.json`       | Missions verification ruled out (non-resident, honorary, closed, mislabelled), with evidence. Never displayed.                                        |
| `data/regions.json`               | Display regions, in order.                                                                                                                            |
| `cli/`                            | The project CLI (`node cli/main.ts`). `seed build` writes `seed/seed.sql` from `data/`; `db` runs migrations and seeding through wrangler.            |
| `seed/seed.sql`                   | Generated. Replaces all reference data and missions when run.                                                                                         |

## Schema

- **regions**: display groupings (North America, Caribbean, Latin America, Europe, Asia-Pacific, Africa, Middle East).
- **countries**: ISO3 code, name, region, UN region and subregion.
- **cities**: country, lat/lng, `is_capital`. Every country has its capital; other host cities are added as needed.
- **organizations** and **org_locations**: organisations are attributes of cities, many-to-many (the UN is in New York, Geneva, Vienna and Nairobi).
- **source_states**: who sends missions. The 14 independent CARICOM states plus the OECS. Montserrat is not a source.
- **missions**: source to host city, resident missions only (no honorary consuls, no non-resident accreditation).
  - `mission_type`: embassy, high_commission, permanent_mission, consulate_general, consulate, other.
  - `status`: active, temporarily_closed or closed.
  - `confidence`: confirmed (web source and Google agree), likely (one strong source) or unconfirmed.
  - `google_place_id` powers "Open in Google Maps" links: `https://www.google.com/maps/search/?api=1&query=<name>&query_place_id=<id>`. Google's terms forbid storing Google coordinates, so we don't.
  - `joint_mission` tags a shared embassy, e.g. `oecs-rabat`. The notes name the member states that share it.
- **mission_evidence**: the sources behind each mission (scan, ministry list, host-country list, news, Google, Wikidata), with the date each was checked.
- **rejected_claims** and **rejected_claim_evidence**: claims we checked and ruled out, from the scan, an earlier verification pass or Google. `reason` is non_resident, honorary, closed, not_a_mission, moved, restructured or unclear. `claimed_type` is what was claimed (the scan entry or Google's place name), not what we found. `city_id` is set only when the city is already in `cities`. Check here before adding a mission, so a ruled-out claim is not re-added without new evidence.
- **mission_presence** (view): what the matrix and map show. One row per source and city: active missions, consulates excluded.
- **mission_presence_all** (view): the same, consulates included. Not displayed yet.

## Editing the data

1. Edit the JSON files in `data/`. A new host city goes in `data/extra-cities.json`, with coordinates we may keep (Natural Earth, OpenStreetMap or Wikidata, never Google).
2. `npm run seed:build` regenerates `seed/seed.sql`. It fails with a clear message on an unknown city, a duplicate, or a bad type, status or confidence.
3. `npm run db:seed:local` loads it locally. For the remote database, run `npm run db:seed:remote` with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set (see "Remote database" below).

`npm run seed:check` fails if `seed/seed.sql` is stale, for CI.

Data decisions so far:

- Brussels and Rabat host joint embassies of OECS member states. They are held as OECS missions, not as each member's (1 December 2026): selecting Dominica does not show Rabat, selecting the OECS does. Grenada's own Brussels embassy is a separate row. The member-state rows are kept in `data/rejected-claims.json` with reason `restructured`.
- Dakhla is coded under Morocco, and the project refers only to Morocco (30 November 2026). There is no Western Sahara country row. The maps follow this by drawing no border between Morocco and Western Sahara (`src/ui/map/world-paths.ts`); Xavier confirmed this map treatment on 2 December 2026 ("No border, Morocco only").
- Verification run 1 (30 November 2026) checked every mission against web sources and Google Places. Four non-resident missions were removed, one was marked temporarily closed, and 71 missions were added.
- A review of the matrix (30 November and 1 December 2026) decided: Belize's embassy is shown under San Salvador (the building is in Antiguo Cuscatlán), Grenada and Saint Lucia have no resident mission in Geneva, Antigua and Barbuda's Geneva mission is temporarily closed, and Taiwan was first named China (Taiwan); on 6 December 2026 Xavier changed it to the UN style, Taiwan, Province of China. The matrix labels the New York row United Nations.
- Cities are listed by region, then A to Z within each region (Xavier, 2 December 2026). San Salvador's place out of order in the reviewed matrix came from a renamed row, not a rule, so no row order is stored.
- A follow-up the same day searched Google Places for every state and country pair with no embassy on record. It found no new resident missions; ruled-out claims, including the removed ones, are in `data/rejected-claims.json`.

States with no published data simply have no rows yet.

## Remote database

Commands that reach Cloudflare read `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from the
environment. In Claude Code on the web they are variables of the project's environment.

```sh
# The remote database (missions-map) already exists; its id is in wrangler.jsonc.
npm run db:migrate:remote
npm run db:seed:remote
```

To set up a fresh Cloudflare account or environment:

1. Set that account's `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as environment variables.
2. `npx wrangler d1 create missions-map`.
   When wrangler offers to add the database to your config, answer **no**: saying yes adds a
   second entry, and commands keep using the old id.
3. Replace `database_id` in the existing `DB` entry of `wrangler.jsonc` with the printed id.
4. Run the migrate and seed commands above.

## Preview site

The preview (https://missions-map-preview.professor-eggs.workers.dev) is a separate Worker with
static files only (`wrangler.preview.jsonc`): no Worker code, no database and no secrets, so the
corrections form cannot send from it. Deploy it with `bash scripts/deploy-preview.sh` from a clean,
committed tree. It checks the seed, builds the site, writes `/api/atlas` with
`node cli/main.ts atlas export` (the same data-layer function the Worker uses, run on
`seed/seed.sql`), and uploads the result. `/version.txt` names the commit it was built from. New
builds go on the preview before review, so it can be ahead of or behind production: never cite it
as the current data. Production (`wrangler.jsonc`) answers only on its own domain: its workers.dev
address and preview URLs are off.

## Secrets

No secret is kept in the repository. Each lives in one of three places:

| Secret                                   | Where                                               | Needed for                                                                                                                                          |
| ---------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`                   | Environment variable (Claude Code environment)      | Remote D1, deploys. Account token with D1, Workers Scripts, Secrets Store (read) and Turnstile edit, and Workers Routes and DNS on the site's zone. |
| `CLOUDFLARE_ACCOUNT_ID`                  | Environment variable                                | Not secret, but keeps wrangler from prompting.                                                                                                      |
| `MISSIONS_MAP_PROD_RESEND_API_KEY`       | Cloudflare Secrets Store, bound in `wrangler.jsonc` | The corrections form sending email through Resend.                                                                                                  |
| `MISSIONS_MAP_PROD_TURNSTILE_SECRET_KEY` | Cloudflare Secrets Store, bound in `wrangler.jsonc` | The corrections form's spam check.                                                                                                                  |
| Google Maps key                          | Network secret of the Claude Code environment       | Agents confirming mission addresses. Restricted to Places API (New) and Geocoding API. Added to requests by the proxy; never shipped to the site.   |

Agents can read the Secrets Store but not write to it; a person adds and rotates those secrets.

## Data credits

- Country names and UN regions: [mledoze/countries](https://github.com/mledoze/countries) (npm `world-countries`), ODbL 1.0.
- Capital coordinates: [Natural Earth](https://www.naturalearthdata.com/) populated places, public domain, with manual fixes.
- Map outlines: [world-atlas](https://github.com/topojson/world-atlas), built from Natural Earth, public domain.

## Site decisions

From the approved site spec (Xavier, 2026-12-01), recorded here so the site's wording can be
checked against it:

- Credit: "A MangoByte project", linking to mangobyte.dev. No one else is named
  or credited on the site.
- Licences: the list of diplomatic missions is CC BY 4.0 (other parts keep their own licences,
  see the data credits below); the code is MIT.
- About page (light rewrite 2026-12-03): AI tools were used for the research, and the data was then checked by someone in
  the foreign service (Xavier added the AI line on 2026-12-02). Say nothing more about how the
  data was checked. Consulates are left out for now; honorary consuls and non-resident
  accreditation are out of scope.
- Data credits on the site (Xavier, 2026-12-02; moved 2026-12-03): the sources and licence
  page (`/credits`) credits mledoze/countries for country names (ODbL 1.0, which keeps its
  licence), Natural Earth for capital coordinates and map outlines (public domain) and Wikimedia
  Commons for the flags (unaltered, public domain); the list of diplomatic missions is CC BY 4.0.
  Host-city coordinates outside Natural Earth have no recorded source yet (see
  `data/OPEN_QUESTIONS.md`). The footer names the mission data's licence ("Mission data licence:
  CC BY 4.0") and links to that page, not to About (Xavier, 2026-12-03). Old links to About's
  sources section open the new page.
