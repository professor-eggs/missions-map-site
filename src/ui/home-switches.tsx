import type { JSX } from "@solidjs/web";
import { Flag, FlagOff, Globe, Map as MapIcon } from "lucide";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import { StackToggle } from "@/ui/stack-toggle.tsx";

/** What the home page's switches show and report. */
interface HomeSwitchesProps {
  /** Flags or names on the table's columns. */
  readonly showNames: boolean;
  readonly onNames: () => void;
  /** Whether the globe shows, rather than the flat map. */
  readonly globe: boolean;
  readonly onGlobe: () => void;
}

/**
 * The home page's switches: flags or names on the table's columns, and the map or the globe.
 * @param props The header's props.
 * @returns The switches.
 */
function HomeSwitches(props: HomeSwitchesProps): JSX.Element {
  const messages = useMessages();
  return (
    <div class="home-switches">
      <StackToggle
        current={props.showNames ? "names" : "flags"}
        options={[
          { icon: Flag, key: "flags" },
          { icon: FlagOff, key: "names" },
        ]}
        label={messages.columnsLabel(props.showNames)}
        onNext={props.onNames}
      />
      <StackToggle
        current={props.globe ? "globe" : "map"}
        options={[
          { icon: MapIcon, key: "map" },
          { icon: Globe, key: "globe" },
        ]}
        label={messages.viewLabel(props.globe)}
        onNext={props.onGlobe}
      />
    </div>
  );
}

export { HomeSwitches };
