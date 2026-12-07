import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";

import type { HomeSettings } from "@/ui/home-settings-data.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import type { CardRoom } from "@/ui/map/card-room.ts";
import { ResizeHandle } from "@/ui/resize-handle.tsx";

/** The map's height on phones, as a share of the screen's height in percent. */
const MAP_HEIGHT_START = 34;
const MAP_HEIGHT_LOW = 25;
const MAP_HEIGHT_HIGH = 50;
/** At most half the screen, so the table (the map's text alternative) keeps room for rows. */
const MAP_HEIGHT = {
  max: MAP_HEIGHT_HIGH,
  min: MAP_HEIGHT_LOW,
  presets: [MAP_HEIGHT_LOW, MAP_HEIGHT_START, MAP_HEIGHT_HIGH],
  step: 4,
} as const;
const PERCENT = 100;

/**
 * The pixels in one unit of the map's height (1svh): the map's row measured on screen, divided
 * by the height it was drawn at. Measuring the row itself holds on every phone layout, including
 * short screens where the page scrolls and the frame is taller than the screen.
 * @param mapRow The map row's height in pixels, or 0 before it is laid out.
 * @param height The map's height in svh.
 * @returns The pixels in 1svh.
 */
function pixelsPerHundredth(mapRow: number, height: number): number {
  return mapRow > 0 && height > 0 ? mapRow / height : globalThis.innerHeight / PERCENT;
}

/**
 * The bar between the map (or globe) and the table on phones, which sets the map's height
 * (Xavier, 2026-12-06, layout E). The height is a share of the screen, not of the space left
 * under the header, so it holds still while the title folds away above it.
 * @param props The height, what a resize does, whether the globe shows, the table's id, and
 *   the map row's height in pixels.
 * @returns The handle.
 */
function MapHeightHandle(
  props: Readonly<{
    height: number;
    onHeight: (height: number) => void;
    globe: boolean;
    controls: string;
    mapRow: () => number;
  }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <ResizeHandle
      label={messages.mapHeightLabel(props.globe)}
      along="height"
      kind="map-height-handle"
      controls={props.controls}
      value={props.height}
      {...MAP_HEIGHT}
      pixelsPerUnit={() => pixelsPerHundredth(props.mapRow(), props.height)}
      valueText={messages.percent(Math.round(props.height))}
      onResize={props.onHeight}
    />
  );
}

/**
 * The map's height as drawn on phones: the visitor's setting, raised to at least half the screen
 * while a city or country card is open, so the card has room and the place stays in view above
 * it (Xavier, 2026-12-06). Closing the card returns the map to the setting.
 * @param setting The height the visitor set, in svh.
 * @param cardOpen Whether a card is open.
 * @returns The height to draw, in svh.
 */
function shownMapHeight(setting: number, cardOpen: boolean): number {
  return cardOpen ? Math.max(setting, MAP_HEIGHT_HIGH) : setting;
}

/**
 * The map's height on phones as drawn, and what the bar under it does. While a card is open the
 * map is raised to at least half the screen; once the visitor moves the bar with that card open,
 * the bar's height is drawn as it is, so every key, tap and drag shows at once, and it stays the
 * setting after the card closes. A minimised card gives the room back: the map returns to the
 * setting until the card is brought back (Xavier, 2026-12-06).
 * @param settings The page's settings, as a getter: the height the visitor set (in svh), how to
 *   store a new one, and whether the globe shows.
 * @param cardKey Which card is open ("" for none), as a getter.
 * @returns The height to draw, in svh, as a getter, the bar's resize handler, and where the open
 *   card reports being minimised.
 */
function useShownMapHeight(
  settings: () => Pick<HomeSettings, "globe" | "mapHeight" | "setMapHeight">,
  cardKey: () => string,
): { height: () => number; onHeight: (height: number) => void; room: CardRoom } {
  // Whether the bar was moved since the open card last changed (opened, switched or closed).
  // Each change starts it again at false, so every opening raises the map.
  const [resized, setResized] = createSignal((): boolean => {
    cardKey();
    return false;
  });
  /* Whether the open card is minimised. A new card, or the switch between map and globe (which
     draws the card afresh at full size), starts it again at false. */
  const [minimised, setMinimised] = createSignal((): boolean => {
    cardKey();
    settings().globe();
    return false;
  });
  function shown(): number {
    const raised = cardKey() !== "" && !resized() && !minimised();
    return shownMapHeight(settings().mapHeight(), raised);
  }
  return {
    height: shown,
    // A move that ends where the map already is (a key at the limit) changes nothing.
    onHeight: (height): void => {
      if (height !== shown()) {
        setResized(true);
        settings().setMapHeight(height);
      }
    },
    room: {
      report: (on): void => {
        setMinimised(on);
      },
    },
  };
}

export { MAP_HEIGHT_START, MapHeightHandle, shownMapHeight, useShownMapHeight };
