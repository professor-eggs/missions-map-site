# Flag sources

The national flags in `public/flags/` are the Wikimedia Commons SVG files, byte for byte as
published. Approved source: Wikimedia Commons with verification (Xavier, 2026-11-30). Never
redraw, recolour, crop or restyle them; to change one, download the new Commons revision,
record it here and let `cli/flag-files.test.ts` confirm the bytes.

Downloaded 2026-12-02 from `upload.wikimedia.org`. Every file is in the public domain on
Commons. The Commons SHA-1 below is the one Commons publishes for the revision; the download
matched it. The SHA-256 is what the test checks.

## What was verified

- **Proportions:** each file's width and height match the ratio in that country's flag law
  (shown in brackets).
- **Bytes:** each file matches Commons' published SHA-1 for the revision listed.

## Accepted on visual comparison (not verified)

Xavier compared these files with the flags on the approved moodboard and found them identical
(in the project thread, 2 December 2026: "those flags are identical"). That accepts them for
use. It is not a verification: colours and emblem details have not been checked against each
flag law. Three files were revised on Commons in the week before download (Barbados, Dominica
and Jamaica); see `data/OPEN_QUESTIONS.md` in the private data repository.

## Files

| Source | File      | Commons file                                                                                                                         | Revision             | Ratio (law) | Commons SHA-1                              | SHA-256                                                            |
| ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------- | ----------- | ------------------------------------------ | ------------------------------------------------------------------ |
| ATG    | `ATG.svg` | [Flag of Antigua and Barbuda.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Antigua_and_Barbuda.svg)                           | 2026-03-31T17:14:03Z | 2:3 (2:3)   | `1d9002da1df78f002cf249677477a43163affba1` | `93e3952fcf5eab35b82dda0d850288b1889a77eead213f6ffcdb06bdfe51171f` |
| BHS    | `BHS.svg` | [Flag of the Bahamas.svg](https://commons.wikimedia.org/wiki/File:Flag_of_the_Bahamas.svg)                                           | 2024-10-13T00:35:16Z | 1:2 (1:2)   | `3db489eff3b554033bf065b636c56850b9ad66a7` | `6d4af8fbc02510698da025adad4b03f73085e1b9a50ad48928cb4b6807cfcba3` |
| BRB    | `BRB.svg` | [Flag of Barbados.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Barbados.svg)                                                 | 2026-11-28T13:31:57Z | 2:3 (2:3)   | `d67ffab5291645673181446166d6bd02e8c1b01a` | `85ba0b3ff5f7b7a296aa4c41914f82ff70b6be9822e19c75d5ed0b2746496ff6` |
| BLZ    | `BLZ.svg` | [Flag of Belize.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Belize.svg)                                                     | 2026-03-31T17:05:13Z | 3:5 (3:5)   | `ff5ba8047243266955df6a518f83fbd2bc4354f2` | `52374851127cb3c3f6cd646079ea2ec97d8d04e910ab1f335bb85027d0235ae0` |
| DMA    | `DMA.svg` | [Flag of Dominica.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Dominica.svg)                                                 | 2026-11-28T15:48:48Z | 1:2 (1:2)   | `74b9a24488678b5afed1337bbd002a5d6d9bdf11` | `2b4ef1688f9b154efc8d2018089da54758e5dad6adeb75059fe213c4209fe2e8` |
| GRD    | `GRD.svg` | [Flag of Grenada.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Grenada.svg)                                                   | 2023-01-11T13:37:58Z | 3:5 (3:5)   | `b58f6e45838470a00038f4518a6d243d0739a6f6` | `a2068c160dddaf85e5ac16423100c50d1970990a7468f3e81eed2d11426c689a` |
| GUY    | `GUY.svg` | [Flag of Guyana.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Guyana.svg)                                                     | 2026-08-25T01:41:22Z | 3:5 (3:5)   | `70bf8e2dd672afab02ba486414d571f501634543` | `680182ee72c03b97bf3d51650f8f0f85ef56365344d62a10b33397fbe7d11d8d` |
| HTI    | `HTI.svg` | [Flag of Haiti.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Haiti.svg)                                                       | 2025-01-02T04:18:41Z | 3:5 (3:5)   | `c94c1bd328e4321c9f0f3872cdfd6b79bd42cac6` | `3512c10d45823289a610da6477788847578e6ea9b70328bcc25e0d4cbef42dcb` |
| JAM    | `JAM.svg` | [Flag of Jamaica.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Jamaica.svg)                                                   | 2026-11-29T08:25:36Z | 1:2 (1:2)   | `ba10f319829880d36ae03260afda197986e8583b` | `ebad0857b427c3b40fbba25b83c30d1019b2bfb185fe434a45394abdaba86636` |
| KNA    | `KNA.svg` | [Flag of Saint Kitts and Nevis.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Saint_Kitts_and_Nevis.svg)                       | 2023-08-06T13:11:36Z | 2:3 (2:3)   | `5935e9985294bebe291d30bc099d68c08bbf2805` | `c1b62da9d8c296b824f6ec45839f983f865ae2e1e04dbe873ee915d8bd06430b` |
| LCA    | `LCA.svg` | [Flag of Saint Lucia.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Saint_Lucia.svg)                                           | 2025-02-08T01:45:01Z | 1:2 (1:2)   | `8d9b8d93b577570f5c44a45b7283440dac929d97` | `79d6eec40542439c9e1c848f6c607209a1b8e7c36cb973267df69a6a3c612e74` |
| VCT    | `VCT.svg` | [Flag of Saint Vincent and the Grenadines.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Saint_Vincent_and_the_Grenadines.svg) | 2023-08-06T13:10:44Z | 2:3 (2:3)   | `97d130ac5e0214c6bf5af0ec5bcc930a77de314b` | `91dd575f767f29bfb5a1ffa8fb9771413edb03449ab77eafe900ea675d66c6bf` |
| SUR    | `SUR.svg` | [Flag of Suriname.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Suriname.svg)                                                 | 2024-12-01T21:28:54Z | 2:3 (2:3)   | `b1bb21ac15859de28d94e9c0fe4bee752c35d9ca` | `1dc6655865009e3a89ad49b18ed9e76bb6b723722ea254bb38e78b2f52484f83` |
| TTO    | `TTO.svg` | [Flag of Trinidad and Tobago.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Trinidad_and_Tobago.svg)                           | 2017-12-25T08:51:14Z | 3:5 (3:5)   | `52de7eb7e6f97943891cdcb7b2c9036f1d8531f6` | `71f6d39d7ea27b3201321eec6a22b3529f9ba96d2acd59e440c6484873121baa` |

## How the site shows them

- Only as an image (`<img src="/flags/JAM.svg">`), never inlined into the page: some files
  carry their own `<style>` rules and English `<title>` or motto text, which would leak into
  the page and into screen readers. The image's text alternative is the country's name from
  the data.

## The OECS

The OECS has no file here. Xavier decided on 2026-11-30 that the OECS (and the Commonwealth)
show an acronym badge instead of a flag until permission to use the flag is confirmed. The
research behind it found that Commons has the OECS flag only as a PNG, with no published
specification, and that oecs.int says use of its logo, which the flag is based on, "requires
the express written permission" of the OECS. The site shows an "OECS" badge.
