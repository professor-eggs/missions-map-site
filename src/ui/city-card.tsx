import type { JSX } from "@solidjs/web";
import { X } from "lucide";

import type { City } from "@/domain/city.ts";
import type { CityMissions } from "@/domain/missions-in-city.ts";
import { citySubtitle } from "@/ui/card-summary.ts";
import { CityMissionList } from "@/ui/city-mission-list.tsx";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import { Icon } from "@/ui/icon.tsx";

/** What a city card shows. */
interface CityCardProps {
  readonly city: City;
  readonly entries: readonly CityMissions[];
  readonly onClose: () => void;
}

/**
 * A city's card: every CARICOM country (and the OECS) with a diplomatic mission there. Each
 * row is the link to that diplomatic mission in Google Maps, and hovering or focusing it
 * previews the search (Xavier, 2026-12-02); a mission with no checked place offers a
 * correction instead (Xavier, 2026-12-04). Consulates never reach this card.
 * @param props The city, its diplomatic missions and the close handler.
 * @returns The card's content.
 */
function CityCard(props: CityCardProps): JSX.Element {
  const messages = useMessages();
  return (
    <>
      <div class="card-head">
        <div>
          <h2 id="card-title" tabindex="-1">
            {props.city.name}
          </h2>
          <div class="card-sub">{citySubtitle(props.city)}</div>
        </div>
        <button
          type="button"
          class="card-close"
          aria-label={messages.close}
          onClick={() => {
            props.onClose();
          }}
        >
          <Icon drawing={X} />
        </button>
      </div>
      <div class="card-count">
        {messages.missionCount(props.entries.flatMap((entry) => entry.missions).length)}
      </div>
      <CityMissionList city={props.city} entries={props.entries} />
    </>
  );
}

export { CityCard };
