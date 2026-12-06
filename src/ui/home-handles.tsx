import type { JSX } from "@solidjs/web";

import type { HomeSettings } from "@/ui/home-settings-data.ts";
import { MapHeightHandle } from "@/ui/map-height-handle.tsx";
import { SplitHandle } from "@/ui/split-handle.tsx";

/**
 * The home page's two size handles: the table's width beside the map on wider screens, and the
 * map's height above the table on phones. The style sheet shows the one that fits the screen.
 * @param props The settings, the table pane's id, the page's width, the map row's height in
 *   pixels, the map's height as drawn (in svh), which the bar shows and starts from, and what a
 *   move of the bar does.
 * @returns The handles.
 */
function HomeHandles(
  props: Readonly<{
    settings: HomeSettings;
    controls: string;
    width: () => number;
    mapRow: () => number;
    mapHeight: () => number;
    onMapHeight: (height: number) => void;
  }>,
): JSX.Element {
  return (
    <>
      <SplitHandle
        share={props.settings.split()}
        onShare={props.settings.setSplit}
        globe={props.settings.globe()}
        controls={props.controls}
        width={props.width}
      />
      <MapHeightHandle
        height={props.mapHeight()}
        onHeight={props.onMapHeight}
        globe={props.settings.globe()}
        controls={props.controls}
        mapRow={props.mapRow}
      />
    </>
  );
}

export { HomeHandles };
export { useShownMapHeight } from "@/ui/map-height-handle.tsx";
export { CardRoomContext } from "@/ui/map/card-room.ts";
