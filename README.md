# CARICOM diplomatic missions

Where the CARICOM countries and the OECS keep resident diplomatic missions around the world:
embassies, high commissions and permanent missions, on a map, a globe and a table.

- **Site:** https://caricom-missions-map.mangobyte.dev
- **Corrections:** use the [corrections form](https://caricom-missions-map.mangobyte.dev/corrections)
  on the site, or open a correction issue here.
- A MangoByte project.

The source of truth is the private data repository. This repository's `data/`, the database
(Cloudflare D1, SQLite) and the site with its maps are views of it.

## Running the site

```sh
npm install
npm run db:reset:local     # create the local database and load the data
npm run dev                # the site, on http://localhost:5173
npm run check              # formatting, lint, types, unused code, tests, seed freshness
```

The site is Solid 2 with Vite, drawn with D3 and TopoJSON on canvas, and served by a
Cloudflare Worker (`src/server/`) that answers `/api/atlas` and the corrections form. Code
layout and the rules every change follows (including agents) are in [AGENTS.md](AGENTS.md).

## Licences

- Code: MIT (see [LICENSE](LICENSE)). The MIT licence covers the code only, not the data.
- The project's own data (missions, rejected claims, organisations, regions, source states and
  the list of extra host cities): CC BY 4.0. Host-city coordinates have no stated licence yet.
- `data/countries.json` stays under ODbL 1.0. The flags, fonts and map outlines keep their own
  licences. Details in [data/LICENSE.md](data/LICENSE.md).

## Where the data comes from

The research behind the data (notes, source listings, review records) lives in a private
repository, `professor-eggs/missions-map-data`. `data/` here is its public copy, written by
`node cli/main.ts data export <data-checkout>`, which keeps only the published fields and drops
notes and links to private documents. Corrections are welcome through the site's corrections
form or a GitHub issue.

## Database quick start (local, no Cloudflare account needed)

```sh
npm install
npm run db:reset:local     # apply migrations, then load seed/seed.sql
npx wrangler d1 execute missions-map --local --command "SELECT * FROM mission_presence LIMIT 5"
```

Wrangler keeps local data per `database_id`. If your local database looks empty after
pulling a change to `wrangler.jsonc`, run `npm run db:reset:local`.

## Layout

| Path                          | What it is                                                                                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `migrations/`                 | D1 schema migrations, applied in order by `wrangler d1 migrations apply`.                                                                             |
| `data/missions/<SOURCE>.json` | Public copy of the missions. One file per source: city, type, status, confidence, Google place id, evidence.                                          |
| `data/countries.json`         | 202 countries and territories (193 UN members, Holy See, Palestine, Kosovo, Taiwan, and five territories that host missions) with region and capital. |
| `data/extra-cities.json`      | Host cities that are not capitals (New York, Geneva, Toronto, Miami, Dakhla and so on).                                                               |
| `data/organizations.json`     | International organisations and the cities they sit in.                                                                                               |
| `data/source-states.json`     | The 14 CARICOM states plus the OECS.                                                                                                                  |
| `data/rejected-claims.json`   | Missions verification ruled out (non-resident, honorary, closed, mislabelled), with evidence. Never displayed.                                        |
| `data/regions.json`           | Display regions, in order.                                                                                                                            |
| `cli/`                        | The project CLI (`node cli/main.ts`). `seed build` writes `seed/seed.sql` from `data/`; `db` runs migrations and seeding through wrangler.            |
| `seed/seed.sql`               | Generated. Replaces all reference data and missions when run.                                                                                         |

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
  - `joint_mission` tags a shared embassy, e.g. `oecs-rabat`. The member states that share it are recorded in the private data repository.
- **mission_evidence**: the sources behind each mission (scan, ministry list, host-country list, news, Google, Wikidata), with the date each was checked.
- **rejected_claims** and **rejected_claim_evidence**: claims we checked and ruled out, from the scan, an earlier verification pass or Google. `reason` is non_resident, honorary, closed, not_a_mission, moved, restructured or unclear. `claimed_type` is what was claimed (the scan entry or Google's place name), not what we found. `city_id` is set only when the city is already in `cities`. Check here before adding a mission, so a ruled-out claim is not re-added without new evidence.
- **mission_presence** (view): what the matrix and map show. One row per source and city: active missions, consulates excluded.
- **mission_presence_all** (view): the same, consulates included. Not displayed yet.

## Editing the data

1. Edit the data in the private data repository, then run `node cli/main.ts data export <data-checkout>` here, then `npm run seed:build`. Never hand-edit `data/`. A new host city goes in `data/extra-cities.json` of the data repository, with coordinates we may keep (Natural Earth, OpenStreetMap or Wikidata, never Google).
2. `npm run seed:build` regenerates `seed/seed.sql`. It fails with a clear message on an unknown city, a duplicate, or a bad type, status or confidence.
3. `npm run db:seed:local` loads it locally. For the remote database, run `npm run db:seed:remote` with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set (see "Remote database" below).

`npm run seed:check` fails if `seed/seed.sql` is stale, for CI.

Data rules in force. Who decided each one, when and why is recorded in `DECISIONS.md` in the
private data repository; read it before changing the data or answering a suggested correction.

- Shared OECS embassies (Brussels, Rabat) are OECS missions, not each member's: selecting
  Dominica does not show Rabat, selecting the OECS does. Grenada's own Brussels embassy is a
  separate row. The member-state rows are rejected claims with reason `restructured`.
- Dakhla is coded under Morocco, and the project refers only to Morocco. There is no Western
  Sahara country row, and the maps draw no border between Morocco and Western Sahara
  (`src/ui/map/world-paths.ts`).
- Belize's embassy in El Salvador is shown under San Salvador (the building is in Antiguo
  Cuscatlán). Grenada and Saint Lucia have no resident mission in Geneva. Antigua and Barbuda's
  Geneva mission and Jamaica's embassy in Santo Domingo are temporarily closed.
- A mission whose place could not be confirmed has no Google place id; its city card offers
  "suggest a map location" instead of a Maps link.
- Consulates are stored with their mission type but not displayed.
- Taipei's country is named in the UN style, Taiwan, Province of China. The matrix labels the
  New York row United Nations.
- Columns follow a fixed order of the CARICOM countries, OECS last. When names replace flags, a
  column shows the country's full name from the data ("Antigua and Barbuda").
- Cities are listed by region, then A to Z within each region; no row order is stored.
- Every mission was checked against web sources and Google Places (30 November 2026); claims
  ruled out are in `data/rejected-claims.json`. Check there before adding a mission.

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

## Suggested corrections

The corrections form stores each correction it accepts in the private `corrections` table of the
production database (`migrations/0005_corrections.sql`); nothing is emailed. No public route,
export or agent tool reads that table, and seeding never touches it. List them, newest first:

```sh
node cli/main.ts db corrections --remote
```

The table comes from a migration: run `npm run db:migrate:remote` before deploying a Worker that
writes to it, or every correction is refused as "not sent" until you do.

## Preview site

The preview (https://missions-map-preview.professor-eggs.workers.dev) is a separate Worker with
static files only (`wrangler.preview.jsonc`): no Worker code, no database and no secrets, so the
corrections form cannot store anything from it. Deploy it with `bash scripts/deploy-preview.sh` from a clean,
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
| `MISSIONS_MAP_PROD_TURNSTILE_SECRET_KEY` | Cloudflare Secrets Store, bound in `wrangler.jsonc` | The corrections form's spam check.                                                                                                                  |
| Google Maps key                          | Network secret of the Claude Code environment       | Agents confirming mission addresses. Restricted to Places API (New) and Geocoding API. Added to requests by the proxy; never shipped to the site.   |

Agents can read the Secrets Store but not write to it; a person adds and rotates those secrets.

## Data credits

- Country names and UN regions: [mledoze/countries](https://github.com/mledoze/countries) (npm `world-countries`), ODbL 1.0.
- Capital coordinates: [Natural Earth](https://www.naturalearthdata.com/) populated places, public domain, with manual fixes.
- Map outlines: [world-atlas](https://github.com/topojson/world-atlas), built from Natural Earth, public domain.
- Flags: Wikimedia Commons, unaltered, public domain (see `data/flags/SOURCE.md`).
- Fonts: IBM Plex Sans, IBM Plex Mono and Spectral SC, each under the licence file beside it in `public/fonts/`.

## Site decisions

From the approved site spec (Xavier, 2026-12-01), recorded here so the site's wording can be
checked against it:

- Credit: "A MangoByte project", linking to mangobyte.dev, and beside it "Renee L.", linking to
  the project sponsor's LinkedIn profile (Xavier, 2027-01-01). No one else is named or credited on
  the site.
- Licences: as in "Licences" above (code MIT, list of diplomatic missions CC BY 4.0, other
  data under its own licence).
- About page (light rewrite 2026-12-03): AI tools were used for the research, and the data was then checked by someone in
  the foreign service (Xavier added the AI line on 2026-12-02). Say nothing more about how the
  data was checked. Consulates are left out for now; honorary consuls and non-resident
  accreditation are out of scope.
- Data credits on the site (Xavier, 2026-12-02; moved 2026-12-03): the sources and licence
  page (`/credits`) credits mledoze/countries for country names (ODbL 1.0, which keeps its
  licence), Natural Earth for capital coordinates and map outlines (public domain) and Wikimedia
  Commons for the flags (unaltered, public domain); the list of diplomatic missions is CC BY 4.0.
  Host-city coordinates outside Natural Earth have no recorded source yet (an open question
  in the private data repository). The footer names the mission data's licence ("Mission data licence:
  CC BY 4.0") and links to that page, not to About (Xavier, 2026-12-03). Old links to About's
  sources section open the new page. The footer's last link is the source code on GitHub
  (Xavier, 2026-12-04).
