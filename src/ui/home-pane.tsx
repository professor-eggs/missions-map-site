import type { JSX } from "@solidjs/web";
import { createMemo, Show } from "solid-js";

import { cardSummary } from "@/ui/card-summary.ts";
import { GlobeSlot } from "@/ui/globe/globe-slot.tsx";
import { HomeCardView } from "@/ui/home-card-view.tsx";
import { homeMapContent } from "@/ui/home-map-content.ts";
import type { useHomeState } from "@/ui/home-state.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import type { MapShapes } from "@/ui/map/draw-map.ts";
import { MapSlot } from "@/ui/map/map-slot.tsx";

/** What the right-hand pane shows and reports. */
interface HomePaneProps {
  readonly home: ReturnType<typeof useHomeState>;
  readonly shapes: MapShapes;
  /** Whether the globe shows, rather than the flat map. */
  readonly globe: boolean;
  /** How the globe fetches its outlines. */
  readonly load: typeof fetch;
}

/**
 * Whether the open card came with a switch of view rather than being opened: a switch between
 * the map and the globe redraws the card, and focus stays where the visitor left it. Opening
 * another card (or closing this one) ends it.
 * @param globe Whether the globe shows, as a getter.
 * @param cardKey Which card is open, as a getter.
 * @returns Whether the open card stays quiet, as a getter.
 */
function useQuietCard(globe: () => boolean, cardKey: () => string): () => boolean {
  const state = createMemo<{ globe: boolean; key: string; quiet: boolean }>((previous) => {
    const now = { globe: globe(), key: cardKey() };
    if (!previous || previous.key !== now.key) {
      return { ...now, quiet: false };
    }
    return previous.globe === now.globe ? previous : { ...now, quiet: true };
  });
  return () => state().quiet;
}

/**
 * The home page's right-hand pane: the flat map, or the globe in its place, each with the
 * open city or country card.
 * @param props The page's state, the map's layers, the switch and the globe's fetch function.
 * @returns The pane.
 */
function HomePane(props: HomePaneProps): JSX.Element {
  const messages = useMessages();
  const quiet = useQuietCard(
    () => props.globe,
    () => props.home.cardKey(),
  );
  function showCard(): JSX.Element {
    return (
      <HomeCardView
        card={props.home.card()}
        onCity={(cityId) => {
          props.home.openCity(cityId, true);
        }}
        onClose={props.home.close}
      />
    );
  }
  return (
    <Show
      when={props.globe}
      fallback={
        <MapSlot
          content={{
            ...homeMapContent(props.home.model(), props.home.card(), props.shapes),
            ...(quiet() ? { quiet: true } : {}),
          }}
          onPick={(cityId) => {
            props.home.openCity(cityId, false);
          }}
          onReset={props.home.close}
          cardKey={props.home.cardKey()}
          card={showCard}
          summary={() => cardSummary(props.home.card(), messages)}
          focusCard={!quiet()}
        />
      }
    >
      <GlobeSlot
        matrix={props.home.model().matrix}
        selection={props.home.selection()}
        load={props.load}
        cardKey={props.home.cardKey()}
        card={showCard}
        cardSummary={() => cardSummary(props.home.card(), messages)}
        onReset={props.home.close}
        focusCard={!quiet()}
      />
    </Show>
  );
}

export { HomePane };
