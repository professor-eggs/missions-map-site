import { turnGlobe, zoomGlobe } from "./globe-motion.ts";
import type { GlobeView } from "./globe-view-data.ts";

/** How far an arrow key turns the globe, in degrees, and how much + and − zoom. */
const KEY_TURN = 10;
const ZOOM_STEP = 1.4;
/** Degrees turned per pixel dragged is this over the globe's radius, so the land under the
 * pointer follows it at the globe's centre. */
const HALF_CIRCLE = 180;
const DRAG = HALF_CIRCLE / Math.PI;
/** Pixels per wheel line and per wheel page, for wheels that report in lines or pages. */
const LINE_PX = 16;
const PAGE_PX = 800;
/** Zoom per wheel unit; a trackpad pinch (ctrl + wheel) is finer-grained, so it moves more. */
const WHEEL = 0.0015;
const PINCH_WHEEL = 0.01;

/** Arrows move the view, as on the flat map: left looks west, up looks north. */
const KEY_TURNS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowDown: [0, -KEY_TURN],
  ArrowLeft: [KEY_TURN, 0],
  ArrowRight: [-KEY_TURN, 0],
  ArrowUp: [0, KEY_TURN],
};

/**
 * Moves the globe for an unmodified key.
 * @param view The globe.
 * @param key The key.
 * @returns True when the key moved the globe.
 */
function moveForKey(view: () => GlobeView, key: string): boolean {
  const turn = KEY_TURNS[key];
  if (Object.hasOwn(KEY_TURNS, key) && turn) {
    turnGlobe(view, turn);
    return true;
  }
  if (key === "+" || key === "=" || key === "-") {
    zoomGlobe(view, key === "-" ? 1 / ZOOM_STEP : ZOOM_STEP);
    return true;
  }
  return false;
}

/**
 * Handles a key on the focused globe: arrows turn it, + and − zoom. A key held with ctrl, meta
 * or alt is left to the browser, so its own zoom still works.
 * @param view The globe.
 * @param press The key, and whether a modifier was held.
 * @returns True when the key moved the globe.
 */
function globeKey(
  view: () => GlobeView,
  press: Readonly<{ key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }>,
): boolean {
  const modified = [press.ctrlKey, press.metaKey, press.altKey].includes(true);
  return !modified && moveForKey(view, press.key);
}

/**
 * Zooms one step in or out, for the buttons.
 * @param view The globe.
 * @param direction 1 to zoom in, -1 to zoom out.
 */
function zoomStep(view: () => GlobeView, direction: 1 | -1): void {
  zoomGlobe(view, ZOOM_STEP ** direction);
}

/**
 * Zooms for a wheel turn or a trackpad pinch.
 * @param view The globe.
 * @param wheel The wheel's movement and its unit (pixels, lines or pages), and whether ctrl
 * was held (a trackpad pinch).
 */
function wheelZoom(
  view: () => GlobeView,
  wheel: Readonly<{ deltaY: number; deltaMode: number; ctrlKey: boolean }>,
): void {
  const unit = [1, LINE_PX, PAGE_PX][wheel.deltaMode] ?? 1;
  zoomGlobe(view, Math.exp(-wheel.deltaY * unit * (wheel.ctrlKey ? PINCH_WHEEL : WHEEL)));
}

/**
 * Pointer handling: one pointer turns the globe, two pinch to zoom.
 * @param view The globe.
 * @returns What each pointer event does.
 */
function createPointers(view: () => GlobeView): Readonly<{
  down: (id: number, at: readonly [number, number]) => void;
  move: (id: number, at: readonly [number, number]) => void;
  up: (id: number) => void;
}> {
  const pointers = new Map<number, readonly [number, number]>();
  let spread = 0;
  function pinch(): void {
    const [first, second] = [...pointers.values()];
    const distance = first && second ? Math.hypot(first[0] - second[0], first[1] - second[1]) : 0;
    if (spread > 0 && distance > 0) {
      zoomGlobe(view, distance / spread);
    }
    spread = distance;
  }
  return {
    down: (id, at): void => {
      pointers.set(id, at);
      spread = 0;
    },
    move: (id, at): void => {
      const before = pointers.get(id);
      if (!before) {
        return;
      }
      pointers.set(id, at);
      if (pointers.size === 1) {
        const degrees = DRAG / view().projection.scale();
        turnGlobe(view, [(at[0] - before[0]) * degrees, (at[1] - before[1]) * degrees]);
      } else {
        pinch();
      }
    },
    up: (id): void => {
      pointers.delete(id);
      spread = 0;
    },
  };
}

export { createPointers, globeKey, wheelZoom, zoomStep };
