import type { JSX } from "@solidjs/web";

import { Flag } from "@/ui/flag.tsx";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import type { RowLabelProps } from "@/ui/row-label-props.ts";

/**
 * A city-card row's flag and name. When the country has two diplomatic missions in the city
 * (an embassy and a permanent mission), the name says which.
 * @param props The country, the mission and whether to name its kind.
 * @returns The flag and name.
 */
function MissionRowLabel(props: RowLabelProps): JSX.Element {
  const messages = useMessages();
  return (
    <>
      <Flag source={props.source} decorative />
      <span class="row-name">
        {props.named
          ? `${props.source.name} · ${messages.missionKind(props.mission.type)}`
          : props.source.name}
      </span>
    </>
  );
}

export { MissionRowLabel };
