import { describe, expect, it } from "vitest";

import { titleFold } from "@/ui/title-fold.ts";

const TITLE = 120;
const PLENTY = 900;
const SHORT = 150;
const PAST = 60;
const BETWEEN = 20;

describe("titleFold", () => {
  it("folds once the table scrolls well down and has room to stay there", () => {
    expect.hasAssertions();
    expect(titleFold(false, { room: PLENTY, title: TITLE, titleRow: TITLE, top: PAST })).toBe(true);
  });

  it("does not fold when the fold would clamp the scroll back to the top", () => {
    expect.hasAssertions();
    expect(titleFold(false, { room: SHORT, title: TITLE, titleRow: TITLE, top: PAST })).toBe(false);
  });

  it("holds its state between the two thresholds", () => {
    expect.hasAssertions();
    expect(titleFold(true, { room: PLENTY, title: TITLE, titleRow: TITLE, top: BETWEEN })).toBe(
      true,
    );
    expect(titleFold(false, { room: PLENTY, title: TITLE, titleRow: TITLE, top: BETWEEN })).toBe(
      false,
    );
  });

  it("unfolds near the top, whatever the room", () => {
    expect.hasAssertions();
    expect(titleFold(true, { room: PLENTY, title: TITLE, titleRow: TITLE, top: 0 })).toBe(false);
  });
});
