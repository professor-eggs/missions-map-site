import type { JSX } from "@solidjs/web";
import { ArrowUpRight } from "lucide";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import { Icon } from "@/ui/icon.tsx";
import { MissionRowLabel } from "@/ui/mission-row-label.tsx";
import type { RowLabelProps } from "@/ui/row-label-props.ts";

/**
 * A city-card row for a diplomatic mission with a checked Google place: the whole row is the
 * link to it in Google Maps, in a new tab (Xavier, 2026-12-02).
 * @param props The link, the mission and its country, and the hover handlers.
 * @returns The row.
 */
function MapsRow(
  props: RowLabelProps & Readonly<{ url: string; onEnter: () => void; onLeave: () => void }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <li>
      <a
        href={props.url}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => {
          props.onEnter();
        }}
        onMouseLeave={() => {
          props.onLeave();
        }}
        onFocus={() => {
          props.onEnter();
        }}
        onBlur={() => {
          props.onLeave();
        }}
      >
        <MissionRowLabel source={props.source} mission={props.mission} named={props.named} />
        <span class="visually-hidden">{messages.newTab}</span>
        <Icon drawing={ArrowUpRight} class="out" />
      </a>
    </li>
  );
}

export { MapsRow };
