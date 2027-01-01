import type { JSX } from "@solidjs/web";
import { createMemo, Errored, Loading, Show } from "solid-js";

import type { Matrix } from "@/domain/build-matrix.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import { DockedCard } from "@/ui/map/docked-card.tsx";
import type { Selection } from "@/ui/selection-data.ts";

import { GlobeCanvas } from "./globe-canvas.tsx";
import { useGlobeLanding } from "./globe-landing.ts";
import { homeGlobeScene, seatNote, seatless } from "./globe-model.ts";
import { loadGlobe } from "./load-globe.ts";

/** What the globe pane shows and reports. */
interface GlobeSlotProps {
  readonly matrix: Matrix;
  readonly selection: Selection;
  /** How the outlines are fetched (the browser's fetch, or a stand-in in tests). */
  readonly load: typeof fetch;
  /** Which card is open ("" for none), and its content. */
  readonly cardKey: string;
  readonly card: () => JSX.Element;
  /** The open card's title and line, for the drawer it minimises into on phones. */
  readonly cardSummary: NonNullable<Parameters<typeof DockedCard>[0]["summary"]>;
  readonly onReset: () => void;
  /** Whether the open card takes focus; not when the view was just switched with it open. */
  readonly focusCard: boolean;
}

/**
 * The globe: the table's selection as lines (an open country's leaving its
 * capital, an open city's arriving), every city as a dot with nothing open, and the open card
 * docked in the pane. The globe sits behind its own loading and error boundary, so the table
 * and the card never wait for the outlines and stay if they fail.
 * @param props The matrix, the selection, the fetch function and the card.
 * @returns The pane.
 */
function GlobeSlot(props: GlobeSlotProps): JSX.Element {
  const messages = useMessages();
  const scene = createMemo(() => homeGlobeScene(props.matrix, props.selection));
  const landing = useGlobeLanding(scene);
  const note = createMemo(() => seatNote(seatless(props.matrix, scene()), messages));
  /* Written out in full: the lint rules ask a promise-returning function to be async and an
     async one to await. */
  const layers = createMemo(async () => {
    const loaded = await loadGlobe(props.load);
    return loaded;
  });
  return (
    <div class="map-pane globe-pane" role="region" aria-label={messages.globeRegion}>
      <Errored
        fallback={
          <p role="alert" class="pane-status">
            {messages.globeFailed}
          </p>
        }
      >
        <Loading
          fallback={
            <p role="status" class="pane-status">
              {messages.globeLoading}
            </p>
          }
        >
          {/* Read here, not only in the canvas's effects: a failure reaches the boundary above
              only from what it renders. */}
          <Show when={layers()}>
            {(loaded) => (
              <GlobeCanvas layers={loaded} marks={landing.marks()} onLanded={landing.onLanded} />
            )}
          </Show>
        </Loading>
      </Errored>
      <Show when={note()}>{(text) => <p class="globe-note">{text()}</p>}</Show>
      {/* Keyed, so each newly opened card takes focus again. */}
      <Show when={props.cardKey} keyed>
        <DockedCard
          card={props.card}
          onReset={props.onReset}
          focus={props.focusCard}
          summary={props.cardSummary}
          waiting={landing.drawing()}
        />
      </Show>
    </div>
  );
}

export { GlobeSlot };
