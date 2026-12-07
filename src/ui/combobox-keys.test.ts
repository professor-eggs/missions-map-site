import { describe, expect, it } from "vitest";

import { comboAction } from "@/ui/combobox-keys.ts";

const OPEN = { active: 1, count: 3, open: true } as const;
const CLOSED = { active: -1, count: 3, open: false } as const;
const LAST = 2;

describe("comboAction", () => {
  it("moves through the suggestions, opening the list and stopping at the ends", () => {
    expect.hasAssertions();
    expect(comboAction("ArrowDown", CLOSED)).toStrictEqual({ active: 0, kind: "move" });
    expect(comboAction("ArrowDown", OPEN)).toStrictEqual({ active: LAST, kind: "move" });
    expect(comboAction("ArrowDown", { ...OPEN, active: LAST })).toStrictEqual({
      active: LAST,
      kind: "move",
    });
    expect(comboAction("ArrowUp", { ...OPEN, active: 0 })).toStrictEqual({
      active: 0,
      kind: "move",
    });
  });

  it("highlights nothing when there are no suggestions", () => {
    expect.hasAssertions();
    const empty = { ...OPEN, active: -1, count: 0 };
    expect(comboAction("ArrowDown", empty)).toStrictEqual({ active: -1, kind: "move" });
    expect(comboAction("ArrowDown", { ...empty, open: false })).toStrictEqual({
      active: -1,
      kind: "move",
    });
    expect(comboAction("ArrowUp", empty)).toStrictEqual({ active: -1, kind: "move" });
  });

  it("picks the highlighted suggestion, and nothing when none is highlighted", () => {
    expect.hasAssertions();
    expect(comboAction("Enter", OPEN)).toStrictEqual({ index: 1, kind: "pick" });
    expect(comboAction("Enter", { ...OPEN, active: -1 })).toStrictEqual({ kind: "none" });
    expect(comboAction("Enter", { ...OPEN, active: 0, count: 0 })).toStrictEqual({ kind: "none" });
    expect(comboAction("Enter", CLOSED)).toStrictEqual({ kind: "none" });
  });

  it("closes the list on Escape, then clears the box, and leaves other keys alone", () => {
    expect.hasAssertions();
    expect(comboAction("Escape", OPEN)).toStrictEqual({ kind: "close" });
    expect(comboAction("Escape", CLOSED)).toStrictEqual({ kind: "clear" });
    expect(comboAction("a", OPEN)).toStrictEqual({ kind: "none" });
    expect(comboAction("constructor", OPEN)).toStrictEqual({ kind: "none" });
  });
});
