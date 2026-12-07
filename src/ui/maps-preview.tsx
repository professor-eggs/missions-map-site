import type { JSX } from "@solidjs/web";
import { MapPin } from "lucide";
import { Show } from "solid-js";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import { Icon } from "@/ui/icon.tsx";
import type { MissionLink } from "@/ui/mission-link.ts";

/**
 * The card's footer: what the hovered or focused row will search for in Google Maps, or that
 * the mission has no checked map location yet.
 * @param props The hovered or focused row's link, or none.
 * @returns The footer.
 */
function MapsPreview(props: Readonly<{ link: MissionLink | undefined }>): JSX.Element {
  const messages = useMessages();
  return (
    <p class="maps-preview" id="maps-preview">
      <Show when={props.link} fallback={<span class="hint">{messages.mapsHint}</span>}>
        {(link) => (
          <>
            <Icon drawing={MapPin} class="pin" />
            <span>
              {link().kind === "maps" ? messages.opensInMaps : messages.noMapLocation}{" "}
              <b>{link().query}</b>
            </span>
          </>
        )}
      </Show>
    </p>
  );
}

export { MapsPreview };
