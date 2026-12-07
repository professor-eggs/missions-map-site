import type { JSX } from "@solidjs/web";

import { useMessages } from "@/ui/i18n/messages-context.ts";

import { panStep, pickAt, zoomStep } from "./map-moves.ts";
import type { MapView } from "./map-view.ts";

/** How far an arrow key pans, in pixels. */
const PAN_PX = 80;
const KEY_MOVES: Readonly<Record<string, readonly [number, number]>> = {
  ArrowDown: [0, PAN_PX],
  ArrowLeft: [-PAN_PX, 0],
  ArrowRight: [PAN_PX, 0],
  ArrowUp: [0, -PAN_PX],
};

/**
 * Handles a key on the focused map: arrows pan, + and − zoom.
 * @param view The map.
 * @param key The key.
 * @returns True when the key moved the map.
 */
function mapKey(view: () => MapView, key: string): boolean {
  const step = KEY_MOVES[key];
  if (step) {
    panStep(view, step);
    return true;
  }
  if (key === "+" || key === "=" || key === "-") {
    zoomStep(view, key === "-" ? -1 : 1);
    return true;
  }
  return false;
}

/**
 * The canvas the map is drawn on. A click on a dot picks its city; the pointer shows a hand
 * over a dot.
 * @param props The map and what to do with a picked city.
 * @returns The canvas.
 */
function MapCanvas(
  props: Readonly<{ view: () => MapView; onPick: (cityId: string) => void }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <canvas
      role="application"
      aria-roledescription={messages.mapRole}
      tabindex="0"
      aria-label={messages.mapLabel}
      ref={(canvas) => {
        props.view().canvas = canvas;
      }}
      onClick={(event) => {
        const id = pickAt(props.view, [event.offsetX, event.offsetY]);
        if (typeof id === "string") {
          props.onPick(id);
        }
      }}
      onKeyDown={(event) => {
        if (mapKey(props.view, event.key)) {
          event.preventDefault();
        }
      }}
      onMouseMove={(event) => {
        const hot = typeof pickAt(props.view, [event.offsetX, event.offsetY]) === "string";
        event.currentTarget.classList.toggle("hot", hot);
      }}
    />
  );
}

export { MapCanvas };
