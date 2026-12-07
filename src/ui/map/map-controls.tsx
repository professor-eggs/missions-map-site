import type { JSX } from "@solidjs/web";
import { Minus, Plus } from "lucide";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import { Icon } from "@/ui/icon.tsx";

import { resetView, zoomStep } from "./map-moves.ts";
import type { MapView } from "./map-view.ts";

/**
 * The zoom buttons and the button back to the Caribbean.
 * @param props The map and what to do on a reset.
 * @returns The controls.
 */
function MapControls(props: Readonly<{ view: () => MapView; onReset: () => void }>): JSX.Element {
  const messages = useMessages();
  return (
    <>
      <div class="zoom-controls">
        <button
          type="button"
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
          aria-label={messages.zoomOut}
          title={messages.zoomOut}
          onClick={() => {
            zoomStep(props.view, -1);
          }}
        >
          <Icon drawing={Minus} />
        </button>
      </div>
      <button
        type="button"
        class="map-reset"
        title={messages.resetViewLabel}
        aria-label={messages.resetViewLabel}
        onClick={() => {
          props.onReset();
          resetView(props.view);
        }}
      >
        {messages.resetView}
      </button>
    </>
  );
}

export { MapControls };
