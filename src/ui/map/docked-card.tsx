import type { JSX } from "@solidjs/web";
import { createEffect, createUniqueId, onSettled, Show } from "solid-js";

import type { CardSummary } from "@/ui/card-summary.ts";
import { CardDrawer, MinimiseButton, useMinimised } from "@/ui/map/card-minimise.tsx";

/** What the docked card shows and reports. */
interface DockedCardProps {
  /** The open card's content, as a function so the props stay read-only. */
  readonly card: () => JSX.Element;
  readonly onReset: () => void;
  /** Whether the card takes focus as it opens; not when the view was just switched with it open. */
  readonly focus: boolean;
  /** The card's title and line, for the drawer it can be minimised into. */
  readonly summary?: () => CardSummary;
  /** On the globe: the card is open but inert, unfocused and out of sight until its lines land;
      it takes focus as it rises if the visitor has not moved on. */
  readonly waiting?: boolean;
}

/**
 * Moves focus to the card's heading (when asked), and hands it back to what opened the card when the card
 * goes, if focus was inside it, on its drawer, or lost with it.
 * @param section The card, as a getter.
 * @param focus Whether to move focus to it.
 * @param drawerId The id of the card's drawer, which sits beside it.
 * @returns What hands focus back.
 */
function holdFocus(
  section: () => HTMLElement | undefined,
  focus: boolean,
  drawerId: string,
): () => void {
  const opener = document.activeElement;
  if (focus) {
    section()?.querySelector<HTMLElement>("#card-title")?.focus();
  }
  return (): void => {
    const active = document.activeElement;
    const lost =
      active === null ||
      active === document.body ||
      active.id === drawerId ||
      section()?.contains(active) === true;
    if (lost && opener instanceof HTMLElement && opener.isConnected) {
      opener.focus();
    }
  };
}

/**
 * Moves focus to the card's heading only if focus is still where it was when the card began
 * to wait, or was lost: never pulls it from where the visitor has moved on to.
 * @param section The card, as a getter.
 * @param from What had focus when the wait began, as a getter.
 */
function focusIfStayed(section: () => HTMLElement | undefined, from: () => Element): void {
  const active = document.activeElement ?? document.body;
  if (active === from() || active === document.body) {
    section()?.querySelector<HTMLElement>("#card-title")?.focus({ preventScroll: true });
  }
}

/**
 * A card that waits on the globe is inert and leaves focus where it was (focus on a card nobody
 * can see would fail WCAG 2.4.7); when it rises into view, focus moves to its heading if the
 * card was opened to take focus.
 * It also hands focus back when the card goes (see holdFocus).
 * @param section The card, as a getter.
 * @param props The card's props.
 * @param drawerId The id of the card's drawer.
 */
function useCardFocus(
  section: () => HTMLElement | undefined,
  props: Pick<DockedCardProps, "focus" | "waiting">,
  drawerId: string,
): void {
  onSettled(() => holdFocus(section, props.focus && props.waiting !== true, drawerId));
  const held: { waited: boolean; from: Element } = { from: document.body, waited: false };
  createEffect(
    () => {
      if (props.waiting === true) {
        return "waiting";
      }
      return props.focus ? "focus" : "shown";
    },
    (state) => {
      if (state === "waiting") {
        held.from = held.waited ? held.from : (document.activeElement ?? document.body);
        held.waited = true;
        return;
      }
      if (held.waited && state === "focus") {
        focusIfStayed(section, () => held.from);
      }
      held.waited = false;
    },
  );
}

/**
 * The open card, docked in the pane: on the globe, and on the flat map while it loads or after
 * it failed, so a city or country opened from the table still shows its diplomatic missions and
 * their links. At every width the card can be minimised into a drawer along the pane's flat foot,
 * so it stops covering the map or globe (option B, Xavier, 2026-12-03); opening another card
 * brings the sheet back.
 * @param props The card's content, the close handler and the drawer's summary.
 * @returns The card, and its drawer while minimised.
 */
function DockedCard(props: DockedCardProps): JSX.Element {
  const found: { section?: HTMLElement } = {};
  const ids = { card: createUniqueId(), drawer: createUniqueId(), minimise: createUniqueId() };
  const { minimised, swap } = useMinimised(ids);
  useCardFocus(() => found.section, props, ids.drawer);
  return (
    <>
      <section
        id={ids.card}
        class={["card docked open", { minimised: minimised(), waiting: props.waiting === true }]}
        aria-labelledby="card-title"
        inert={props.waiting === true}
        ref={(element) => {
          found.section = element;
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            props.onReset();
          }
        }}
      >
        <Show when={props.summary}>
          <MinimiseButton
            id={ids.minimise}
            card={ids.card}
            onMinimise={() => {
              swap(true);
            }}
          />
        </Show>
        {props.card()}
      </section>
      <Show when={minimised() && props.summary}>
        {(summary) => (
          <CardDrawer
            summary={summary()()}
            id={ids.drawer}
            card={ids.card}
            onOpen={() => {
              swap(false);
            }}
            onReset={props.onReset}
          />
        )}
      </Show>
    </>
  );
}

export { DockedCard };
