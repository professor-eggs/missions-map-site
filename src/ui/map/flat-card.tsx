import type { JSX } from "@solidjs/web";
import { createEffect, createUniqueId, Show } from "solid-js";

import type { CardSummary } from "@/ui/card-summary.ts";
import { CardDrawer, MinimiseButton, useMinimised } from "@/ui/map/card-minimise.tsx";
import type { ViewOf } from "@/ui/map/map-view.ts";

/** What the flat map's card shows and reports. */
interface FlatCardProps {
  /** The open card's key, or empty with none open: a new card brings the sheet back. */
  readonly openKey: string;
  /** The open card's content, as a function so the props stay read-only. */
  readonly card: () => JSX.Element;
  /** The open card's title and line, for the drawer it can be minimised into. */
  readonly summary: () => CardSummary;
  readonly onReset: () => void;
  /** The map, which places, opens and closes the card. */
  readonly view: ViewOf;
}

/**
 * The flat map's card. The map hangs it from its city and opens it as the camera settles; at
 * every width it can be minimised into a drawer along the pane's foot, as on the globe (phones
 * Xavier, 2026-12-04; wider screens 2026-12-05). Opening another card brings the sheet back.
 * @param props The card's content, its drawer's summary, and the handlers.
 * @returns The card, and its drawer while minimised.
 */
function FlatCard(props: FlatCardProps): JSX.Element {
  const found: { card?: HTMLElement } = {};
  const ids = { card: createUniqueId(), drawer: createUniqueId(), minimise: createUniqueId() };
  const { minimised, restore, swap } = useMinimised(ids);
  createEffect(() => props.openKey, restore);
  /* The map controller owns this element's other classes (open, docked, below), so a class
     binding would wipe them: the minimised class is toggled directly instead. */
  createEffect(minimised, (on) => {
    found.card?.classList.toggle("minimised", on);
  });
  return (
    <>
      <section
        id={ids.card}
        class="card"
        aria-labelledby="card-title"
        hidden={props.openKey === ""}
        inert
        ref={(card) => {
          found.card = card;
          props.view().card = card;
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            props.onReset();
          }
        }}
      >
        <MinimiseButton
          id={ids.minimise}
          card={ids.card}
          onMinimise={() => {
            swap(true);
          }}
        />
        {props.card()}
      </section>
      <Show when={minimised() && props.openKey !== ""}>
        <CardDrawer
          summary={props.summary()}
          id={ids.drawer}
          card={ids.card}
          onOpen={() => {
            swap(false);
          }}
          onReset={props.onReset}
        />
      </Show>
    </>
  );
}

export { FlatCard };
