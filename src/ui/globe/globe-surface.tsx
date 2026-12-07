import type { JSX } from "@solidjs/web";

import { useMessages } from "@/ui/i18n/messages-context.ts";

import { createPointers, globeKey, wheelZoom } from "./globe-input.ts";
import type { GlobeView } from "./globe-view-data.ts";

/**
 * The canvas the globe is drawn on, and its keyboard, pointer and wheel handling.
 * @param props The globe.
 * @returns The canvas.
 */
function GlobeSurface(props: Readonly<{ view: () => GlobeView }>): JSX.Element {
  const messages = useMessages();
  /* Made once, here: one tracker has to see the press and every move after it. (Built inside
     a JSX prop, it was made again on every read and no drag ever turned the globe.) */
  const pointers = createPointers(() => props.view());
  return (
    <canvas
      role="application"
      aria-roledescription={messages.globeRole}
      aria-label={messages.globeLabel}
      tabindex="0"
      ref={(canvas) => {
        props.view().canvas = canvas;
      }}
      onKeyDown={(event) => {
        if (globeKey(props.view, event)) {
          event.preventDefault();
        }
      }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.down(event.pointerId, [event.clientX, event.clientY]);
      }}
      onPointerMove={(event) => {
        pointers.move(event.pointerId, [event.clientX, event.clientY]);
      }}
      onPointerUp={(event) => {
        pointers.up(event.pointerId);
      }}
      onPointerCancel={(event) => {
        pointers.up(event.pointerId);
      }}
      onWheel={(event) => {
        /* The wheel scrolls the page past the globe unless the globe has focus or the wheel
           is a pinch (ctrl or meta held), so the table under it stays in reach. */
        const zooms =
          event.ctrlKey || event.metaKey || document.activeElement === event.currentTarget;
        if (zooms) {
          event.preventDefault();
          wheelZoom(props.view, event);
        }
      }}
    />
  );
}

export { GlobeSurface };
