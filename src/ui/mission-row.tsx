import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import type { City } from "@/domain/city.ts";
import type { DisplayedMission } from "@/domain/displayed-atlas.ts";
import type { Source } from "@/domain/source.ts";
import { MapsRow } from "@/ui/maps-row.tsx";
import { asMapsLink, missionLink } from "@/ui/mission-link.ts";
import { SuggestRow } from "@/ui/suggest-row.tsx";

/** What one row links to. */
type RowLink = ReturnType<typeof missionLink>;

/** What one row shows and reports. */
interface MissionRowProps {
  readonly source: Source;
  readonly mission: DisplayedMission;
  readonly city: City;
  /** True when the country has more than one diplomatic mission here, so each says its kind. */
  readonly named: boolean;
  /** Called with the row's link on hover or focus, and with nothing when they leave. */
  readonly onPeek: (link?: RowLink) => void;
}

/**
 * One row: a country's diplomatic mission. With a checked Google place, the row is the link to
 * it in Google Maps. Without one, the row offers a location suggestion instead, so no row sends
 * a visitor to Google's guess (Xavier, 2026-12-04).
 * @param props The mission, its country, the city and the hover handler.
 * @returns The row.
 */
function MissionRow(props: MissionRowProps): JSX.Element {
  function link(): RowLink {
    return missionLink(props.source, props.mission, props.city);
  }
  function enter(): void {
    props.onPeek(link());
  }
  function leave(): void {
    props.onPeek();
  }
  return (
    <Show
      when={asMapsLink(link())}
      fallback={
        <SuggestRow
          source={props.source}
          mission={props.mission}
          named={props.named}
          onEnter={enter}
          onLeave={leave}
        />
      }
    >
      {(maps) => (
        <MapsRow
          url={maps().url}
          source={props.source}
          mission={props.mission}
          named={props.named}
          onEnter={enter}
          onLeave={leave}
        />
      )}
    </Show>
  );
}

export { MissionRow };
