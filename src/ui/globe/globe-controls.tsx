import type { JSX } from "@solidjs/web";
import { LocateFixed, Minus, Plus } from "lucide";
import { onSettled } from "solid-js";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import { Icon } from "@/ui/icon.tsx";
import { watchTipEscape } from "@/ui/tip-escape.ts";

import { zoomStep } from "./globe-input.ts";
import { showMarks } from "./globe-motion.ts";
import type { GlobeView } from "./globe-view-data.ts";

/**
 * The button that turns the globe back to frame what is open, with its name as a tip.
 * @param props The globe.
 * @returns The button.
 */
function TurnBack(props: Readonly<{ view: () => GlobeView }>): JSX.Element {
  const messages = useMessages();
  return (
    <button
      type="button"
      class="turn-back"
      aria-label={messages.globeResetLabel}
      onClick={() => {
        showMarks(props.view, props.view().marks);
      }}
      onBlur={(event) => {
        event.currentTarget.classList.remove("tip-off");
      }}
      onMouseLeave={(event) => {
        event.currentTarget.classList.remove("tip-off");
      }}
    >
      <Icon drawing={LocateFixed} />
      {/* Shown on hover and on keyboard focus, which a title tooltip never is. */}
      <span class="control-tip" aria-hidden="true">
        {messages.globeResetLabel}
      </span>
    </button>
  );
}

/**
 * The globe's buttons, stacked in its corner: one turns it back to frame what is open (after a
 * drag, or for anyone who cannot drag), then zoom in and out.
 * @param props The globe.
 * @returns The buttons.
 */
function GlobeControls(props: Readonly<{ view: () => GlobeView }>): JSX.Element {
  const messages = useMessages();
  const found: { stack?: HTMLElement } = {};
  onSettled(() => watchTipEscape(() => found.stack, ".turn-back"));
  return (
    <div
      class="zoom-controls"
      ref={(stack) => {
        found.stack = stack;
      }}
    >
      <TurnBack view={props.view} />
      <button
        type="button"
        class="zoom-step"
        aria-label={messages.zoomIn}
        title={messages.zoomIn}
        onClick={() => {
          zoomStep(props.view, 1);
        }}
      >
        <Icon drawing={Plus} />
      </button>
      <button
        type="button"
        class="zoom-step"
        aria-label={messages.zoomOut}
        title={messages.zoomOut}
        onClick={() => {
          zoomStep(props.view, -1);
        }}
      >
        <Icon drawing={Minus} />
      </button>
    </div>
  );
}

export { GlobeControls };
