import type { JSX } from "@solidjs/web";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import { MissionRowLabel } from "@/ui/mission-row-label.tsx";
import type { RowLabelProps } from "@/ui/row-label-props.ts";
import { SiteLink } from "@/ui/site-link.tsx";

/**
 * A city-card row for a diplomatic mission with no checked Google place: the name stands
 * alone, and a quiet chip opens the corrections page, filled in for this diplomatic mission's
 * map location, instead of linking to Google's guess (Xavier, 2026-12-04). Hovering or
 * focusing the row says so in the card's footer.
 * @param props The mission and its country, and the hover handlers.
 * @returns The row.
 */
function SuggestRow(
  props: RowLabelProps & Readonly<{ onEnter: () => void; onLeave: () => void }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <li
      class="unmapped"
      onMouseEnter={() => {
        props.onEnter();
      }}
      onMouseLeave={() => {
        props.onLeave();
      }}
      onFocusIn={() => {
        props.onEnter();
      }}
      onFocusOut={() => {
        props.onLeave();
      }}
    >
      <span class="row-label">
        <MissionRowLabel source={props.source} mission={props.mission} named={props.named} />
      </span>
      <SiteLink
        to={{
          page: "corrections",
          suggest: {
            cityId: props.mission.cityId,
            missionType: props.mission.type,
            sourceId: props.mission.sourceId,
          },
        }}
        class="suggest"
        text={messages.suggestMapLocation}
      />
    </li>
  );
}

export { SuggestRow };
