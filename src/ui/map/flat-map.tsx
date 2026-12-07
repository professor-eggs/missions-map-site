import type { JSX } from "@solidjs/web";
import { createEffect, onSettled } from "solid-js";

import { useMessages } from "@/ui/i18n/messages-context.ts";

import { FlatCard } from "./flat-card.tsx";
import { attachMap, createMapView } from "./map-attach.ts";
import { MapCanvas } from "./map-canvas.tsx";
import { redraw } from "./map-controller.ts";
import { MapControls } from "./map-controls.tsx";
import { present } from "./map-moves.ts";
import type { MapContent } from "./map-view.ts";

/** What the map shows and reports. */
interface FlatMapProps {
  readonly content: MapContent;
  readonly onPick: (cityId: string) => void;
  readonly onReset: () => void;
  /** The open card's content, as a function so the props stay read-only. */
  readonly card: () => JSX.Element;
  /** The open card's title and line, for the drawer it can be minimised into. */
  readonly summary: Parameters<typeof FlatCard>[0]["summary"];
}

/**
 * Moves to the open card once the map is attached; before that, attachMap presents it.
 * @param view The map.
 */
function presentIfAttached(view: ReturnType<typeof createMapView>): void {
  if (view().attached === true) {
    present(view);
  }
}

/**
 * The flat map: Natural Earth 1:50m on canvas, Mercator, opening on the Caribbean. Drag to
 * pan, wheel or pinch to zoom, + and − buttons, and a button back to the Caribbean. Clicking a
 * dot opens its city. The card hangs from its city (or the country's capital) and opens as
 * the camera settles; it can be minimised (see FlatCard). The table is the map's
 * accessible alternative.
 * @param props What to show and the handlers.
 * @returns The map pane.
 */
function FlatMap(props: FlatMapProps): JSX.Element {
  const messages = useMessages();
  const found: { pane?: HTMLElement } = {};
  /* The canvas is drawn outside Solid's tracking (d3's zoom events, animation frames), so the
     map keeps the latest content the page handed over instead of reading props there. */
  const shown: { content?: MapContent } = {};
  const view = createMapView(() => shown.content);
  onSettled(() => attachMap(view, () => found.pane ?? document.body));
  createEffect(
    () => props.content,
    (content) => {
      shown.content = content;
      redraw(view);
    },
  );
  createEffect(
    () => props.content.target?.key,
    () => {
      presentIfAttached(view);
    },
  );
  return (
    <div
      class="map-pane"
      role="region"
      aria-label={messages.mapRegion}
      ref={(pane) => {
        found.pane = pane;
      }}
    >
      <MapCanvas view={view} onPick={props.onPick} />
      <MapControls view={view} onReset={props.onReset} />
      <FlatCard
        openKey={props.content.target?.key ?? ""}
        card={props.card}
        summary={props.summary}
        onReset={props.onReset}
        view={view}
      />
    </div>
  );
}

export { FlatMap };
