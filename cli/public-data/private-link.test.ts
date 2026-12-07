import { describe, expect, it } from "vitest";

import { isPrivateLink } from "./private-link.ts";

const PRIVATE = [
  "https://docs.google.com/spreadsheets/d/x",
  "https://drive.google.com/file/d/x",
  "https://sheets.google.com/x",
  "https://docs.google.com./x",
  "https://forms.gle/x",
  "https://g.co/x",
  "https://g.page/embassy-listing",
  "https://www.google.co.jm/maps/place/High+Commission+of+Jamaica/@1,2",
  "https://www.google.ca/maps/search/?api=1&query=Listing&query_place_id=Y",
  "https://x.goo.gl/y",
  "https://bit.ly/x",
  "https://www.dropbox.com/s/x/review.xlsx",
  "https://1drv.ms/x",
  "https://example.org/file?token=abc",
  "https://user:pass@example.org/x",
  "https://mega.nz/file/AbC#decryptionKey",
  "https://example.org/x#access_token=abc",
  "https://web.archive.org/web/2026/https://docs.google.com/spreadsheets/d/x",
  "https://web.archive.org/web/2026/https://www.google.com/maps/place/Embassy+Listing/@1,2,17z",
  "https://www.bing.com/ck/a?u=https%3A%2F%2Fwww.google.com%2Fmaps%2Fsearch%2F%3Fapi%3D1%26query%3DListing",
  "https://l.facebook.com/l.php?u=https%3A%2F%2Fgithub.com%2Fprofessor-eggs%2Fmissions-map%2Fblob%2Fmain%2Fx",
  "https://example.org/?u=https://x.org/%E0%A4%A",
  "https://example.org/r?a=https://ok.org&b=https://docs.google.com/spreadsheets/d/x",
  "https://example.org/r?a=https://ok.org&b=https://github.com/professor-eggs/missions-map-data/blob/main/x",
  "https://web.archive.org/web/2026/docs.google.com/spreadsheets/d/abc",
  "https://example.org/out?url=//docs.google.com/spreadsheets/d/abc/edit",
  "https://example.org/out?url=docs.google.com%2Fspreadsheets%2Fd%2Fabc",
  "https://example.org/out?to=www.dropbox.com/s/x",
  "https://storage.googleapis.com/x/y",
  "https://gist.github.com/professor-eggs/abc",
  "https://api.github.com/repos/professor-eggs/missions-map-data/contents/data/x.json",
  "https://codeload.github.com/professor-eggs/missions-map/zip/main",
  "https://doc-0k-xx.docs.googleusercontent.com/docs/x",
  "https://www.google.com/maps/d/viewer?mid=x",
  "https://www.google.com/mapsfoo",
  "https://www.google.com/search?q=x",
  "https://github.com/professor-eggs/missions-map/blob/main/data/scan.md",
  "http://GitHub.com/Professor-Eggs/Missions-Map/blob/main/x",
  "https://github.com/professor-eggs/missions-map-data/blob/main/data/OPEN_QUESTIONS.md",
  "https://raw.githubusercontent.com/professor-eggs/missions-map/main/x",
  "mailto:someone@example.org",
  "not a link",
];

const PUBLIC = [
  "https://www.google.com/maps/search/?api=1&query=x&query_place_id=y",
  "https://www.google.com/maps/place/x",
  "https://mfaft.gov.jm/missions",
  "https://github.com/professor-eggs/missions-map-site/issues/1",
  "https://api.github.com/repos/professor-eggs/missions-map-site",
  "https://en.wikipedia.org/wiki/X",
  "https://example.gov/list#section-2",
  "https://example.gov/list#:~:text=Embassy",
  "https://www.mfa.gov.bz/missions/?region=europe&page=2",
];

describe("private evidence links", () => {
  it.each(PRIVATE)("treats %s as private", (url) => {
    expect.hasAssertions();
    expect(isPrivateLink(url)).toBe(true);
  });

  it.each(PUBLIC)("treats %s as public", (url) => {
    expect.hasAssertions();
    expect(isPrivateLink(url)).toBe(false);
  });
});
