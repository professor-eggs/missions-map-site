import type { JSX } from "@solidjs/web";
import { ChevronDown, ChevronUp } from "lucide";
import { createSignal, flush } from "solid-js";

import type { CardSummary } from "@/ui/card-summary.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import { Icon } from "@/ui/icon.tsx";
import { useCardRoom } from "@/ui/map/card-room.ts";

/**
 * Focuses an element by its id without scrolling the pane or the page to it.
 * @param id The element's id.
 */
function focusWithoutScroll(id: string): void {
  document.querySelector<HTMLElement>(`[id="${id}"]`)?.focus({ preventScroll: true });
}

/**
 * The drawer a minimised card leaves at the foot of the pane; pressing it brings the card back.
 * @param props What it shows, its id, the card's id, and the handlers that restore and close the card.
 * @returns The drawer.
 */
function CardDrawer(
  props: Readonly<{
    summary: CardSummary;
    id: string;
    card: string;
    onOpen: () => void;
    onReset: () => void;
  }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <button
      type="button"
      class="card-drawer"
      id={props.id}
      aria-controls={props.card}
      aria-expanded="false"
      onClick={() => {
        props.onOpen();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          props.onReset();
        }
      }}
    >
      <i class="grab" aria-hidden="true" />
      <span>
        <b>{props.summary.title}</b> · {props.summary.sub}
      </span>
      <span class="visually-hidden">{messages.restoreCard}</span>
      <Icon drawing={ChevronUp} />
    </button>
  );
}

/**
 * The card's minimise button, beside the X.
 * @param props Its id, the card's id, and the handler that minimises the card.
 * @returns The button.
 */
function MinimiseButton(
  props: Readonly<{ id: string; card: string; onMinimise: () => void }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <button
      type="button"
      class="card-min"
      id={props.id}
      aria-label={messages.minimiseCard}
      aria-controls={props.card}
      aria-expanded="true"
      onClick={() => {
        props.onMinimise();
      }}
    >
      <Icon drawing={ChevronDown} />
    </button>
  );
}

/**
 * Whether the card is minimised, and what swaps it with its drawer. Focus follows the swap once
 * it has landed, and the pane never scrolls to it. Each change is reported to the page, which
 * gives a minimised card's room back to the table.
 * @param ids The drawer's and the minimise button's ids.
 * @returns The state, the swap, and what brings the card back without moving focus.
 */
function useMinimised(ids: Readonly<{ drawer: string; minimise: string }>): {
  minimised: () => boolean;
  swap: (to: boolean) => void;
  restore: () => void;
} {
  const [minimised, setMinimised] = createSignal(false);
  const room = useCardRoom();
  return {
    minimised,
    restore: (): void => {
      setMinimised(false);
      room.report(false);
    },
    swap: (to): void => {
      setMinimised(to);
      room.report(to);
      flush();
      focusWithoutScroll(to ? ids.drawer : ids.minimise);
    },
  };
}

export { CardDrawer, MinimiseButton, useMinimised };
