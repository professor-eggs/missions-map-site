import type { JSX } from "@solidjs/web";
import { createSignal, For } from "solid-js";

import type { City } from "@/domain/city.ts";
import type { CityMissions } from "@/domain/missions-in-city.ts";
import { MapsPreview } from "@/ui/maps-preview.tsx";
import type { MissionLink } from "@/ui/mission-link.ts";
import { MissionRow } from "@/ui/mission-row.tsx";
import { ScrollList } from "@/ui/scroll-list.tsx";

/**
 * One row per diplomatic mission, with its country's entry: a country with two in the city
 * (an embassy and a permanent mission) gets two rows.
 * @param entries The countries and their diplomatic missions in the city.
 * @returns The rows.
 */
function missionRows(
  entries: readonly CityMissions[],
): readonly { entry: CityMissions; mission: CityMissions["missions"][number] }[] {
  return entries.flatMap((entry) => entry.missions.map((mission) => ({ entry, mission })));
}

/**
 * A city card's rows and the footer that previews the hovered or focused row's link.
 * @param props The city and its countries' diplomatic missions.
 * @returns The list and its footer.
 */
function CityMissionList(
  props: Readonly<{ city: City; entries: readonly CityMissions[] }>,
): JSX.Element {
  const [peeked, setPeeked] = createSignal<MissionLink>();
  return (
    <>
      <ScrollList
        items={() => (
          <For each={missionRows(props.entries)}>
            {(row) => (
              <MissionRow
                source={row.entry.source}
                mission={row.mission}
                named={row.entry.missions.length > 1}
                city={props.city}
                onPeek={(link) => {
                  setPeeked(link);
                }}
              />
            )}
          </For>
        )}
      />
      <MapsPreview link={peeked()} />
    </>
  );
}

export { CityMissionList };
