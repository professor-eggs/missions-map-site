import type { JSX } from "@solidjs/web";
import { Errored, Loading, Show } from "solid-js";

import { useMessages } from "@/ui/i18n/messages-context.ts";

import { DockedCard } from "./docked-card.tsx";
import { FlatMap } from "./flat-map.tsx";

/**
 * What the map slot shows and reports: the flat map's props, and which card is open ("" for
 * none), known without the world's outlines.
 */
type MapSlotProps = Parameters<typeof FlatMap>[0] & {
  readonly cardKey: string;
  /** Whether the docked card takes focus; not when the view was just switched with it open. */
  readonly focusCard: boolean;
};

/**
 * The map pane while the world's outlines load, or when they fail: one fixed status line, and
 * the open card docked beside it.
 * @param props The status line and the slot's props.
 * @returns The pane.
 */
function MapStatus(props: Readonly<{ text: string; slot: MapSlotProps }>): JSX.Element {
  const messages = useMessages();
  return (
    <div class="map-pane map-status" role="region" aria-label={messages.mapRegion}>
      <p role="status">{props.text}</p>
      {/* Keyed, so each newly opened card takes focus again. */}
      <Show when={props.slot.cardKey} keyed>
        <DockedCard
          card={props.slot.card}
          onReset={props.slot.onReset}
          focus={props.slot.focusCard}
          summary={props.slot.summary}
        />
      </Show>
    </div>
  );
}

/**
 * The flat map behind its own loading and error boundary, so the table never waits for the
 * world's outlines and stays on the page if they fail: the table is the map's accessible
 * alternative, and the card it opens docks in the pane until the map is ready.
 * @param props The flat map's props (its content reads the outlines) and whether a card is open.
 * @returns The map pane, or a status line and the docked card in its place.
 */
function MapSlot(props: MapSlotProps): JSX.Element {
  const messages = useMessages();
  return (
    <Errored fallback={<MapStatus text={messages.mapFailed} slot={props} />}>
      <Loading fallback={<MapStatus text={messages.mapLoading} slot={props} />}>
        <FlatMap
          content={props.content}
          onPick={props.onPick}
          onReset={props.onReset}
          card={props.card}
          summary={props.summary}
        />
      </Loading>
    </Errored>
  );
}

export { MapSlot };
