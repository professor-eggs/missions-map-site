import { createRoot, createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";

import { shownMapHeight, useShownMapHeight } from "@/ui/map-height-handle.tsx";

const LOW = 25;
const SET = 34;
const HALF = 50;
const SMALLER = 46;

describe("shownMapHeight", () => {
  it("raises the map to half the screen while a card is open", () => {
    expect.hasAssertions();
    expect(shownMapHeight(SET, true)).toBe(HALF);
    expect(shownMapHeight(SET, false)).toBe(SET);
  });
});

/**
 * Runs a check on the hook with a setting of 34 and no card open. The hook is made in its own
 * root, and the check's writes happen outside it, as a visitor's would.
 * @param check What to check, given the hook and how to open a card.
 */
function withMap(
  check: (
    map: Readonly<ReturnType<typeof useShownMapHeight>>,
    open: (key: string) => void,
    switchView: () => void,
  ) => void,
): void {
  const made = createRoot((dispose) => {
    const [setting, setSetting] = createSignal(SET);
    const [card, setCard] = createSignal("");
    const [globe, setGlobe] = createSignal(false);
    const map = useShownMapHeight(
      () => ({
        globe,
        mapHeight: setting,
        setMapHeight: (height: number): void => {
          setSetting(height);
        },
      }),
      card,
    );
    return { dispose, map, setCard, setGlobe };
  });
  check(
    made.map,
    (key) => {
      made.setCard(key);
      flush();
    },
    () => {
      made.setGlobe((on) => !on);
      flush();
    },
  );
  made.dispose();
}

describe("useShownMapHeight", () => {
  it("draws what the bar sets while a card is open, and keeps it after the card closes", () => {
    expect.hasAssertions();
    withMap((map, open) => {
      open("city:a");
      expect(map.height()).toBe(HALF);
      map.onHeight(SMALLER);
      flush();
      expect(map.height()).toBe(SMALLER);
      open("");
      expect(map.height()).toBe(SMALLER);
    });
  });

  it("keeps the setting when a move ends where the raised map already is", () => {
    expect.hasAssertions();
    withMap((map, open) => {
      open("city:a");
      map.onHeight(HALF);
      open("");
      expect(map.height()).toBe(SET);
    });
  });

  it("raises the map again for the next opening, of the same card or another", () => {
    expect.hasAssertions();
    withMap((map, open) => {
      open("city:a");
      map.onHeight(LOW);
      open("");
      open("city:a");
      expect(map.height()).toBe(HALF);
      map.onHeight(LOW);
      open("city:b");
      expect(map.height()).toBe(HALF);
    });
  });
});

describe("useShownMapHeight with a minimised card", () => {
  it("gives the room back while the card is minimised, and raises it again when it returns", () => {
    expect.hasAssertions();
    withMap((map, open) => {
      open("city:a");
      map.room.report(true);
      flush();
      expect(map.height()).toBe(SET);
      map.room.report(false);
      flush();
      expect(map.height()).toBe(HALF);
    });
  });

  it("raises the map for a new card, or the same card redrawn on the other view", () => {
    expect.hasAssertions();
    withMap((map, open, switchView) => {
      open("city:a");
      map.room.report(true);
      open("city:b");
      expect(map.height()).toBe(HALF);
      map.room.report(true);
      switchView();
      expect(map.height()).toBe(HALF);
    });
  });
});
