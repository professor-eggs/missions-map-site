# Data licences

The MIT licence in the repository's root `LICENSE` covers the source code only. The data is
licensed separately (Xavier, 6 December 2026):

- **The project's own data**, under
  [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/):
  the list of diplomatic missions (`data/missions/`), the rejected claims
  (`data/rejected-claims.json`), the organisations (`data/organizations.json`), the regions
  (`data/regions.json`), the CARICOM countries and the OECS (`data/source-states.json`), the
  list of host cities that are not capitals (`data/extra-cities.json`, except its coordinates)
  and the generated `seed/seed.sql` (except the coordinates and country data it copies from the
  files below). Credit this project and link to https://caricom-missions-map.mangobyte.dev.
- **Host-city coordinates** (the `lat` and `lng` of `data/extra-cities.json`): their source is
  not recorded yet, so no licence is stated for them. This is an open question.
- **Country names and UN regions** (`data/countries.json`): based on
  [mledoze/countries](https://github.com/mledoze/countries), with edits, under the
  [Open Database License (ODbL 1.0)](https://opendatacommons.org/licenses/odbl/1-0/); the whole
  file stays under ODbL.
- **Capital coordinates** (the `capital` fields of `data/countries.json`): based on
  [Natural Earth](https://www.naturalearthdata.com/) populated places, public domain, with
  manual fixes.
- **Map outlines**: the unmodified [world-atlas](https://github.com/topojson/world-atlas)
  package, built from Natural Earth, public domain. They are not stored in this repository.
- **Flags** (`public/flags/`): the Wikimedia Commons files, unaltered and in the public domain;
  see `data/flags/SOURCE.md`.
- **Fonts** (`public/fonts/`): each under the licence file beside it (SIL Open Font License).

The data here is a public copy. The research behind it (notes, evidence text, the original
scan and the open questions) is kept in a private repository and is not licensed for reuse.
Google Maps place ids are Google's identifiers and are kept only to build links to Google Maps.
