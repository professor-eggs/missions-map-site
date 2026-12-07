import type { JSX } from "@solidjs/web";

import { SPLIT_START } from "@/ui/home-settings.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import { ResizeHandle } from "@/ui/resize-handle.tsx";

/** The table's share of the width, in percent: its limits, arrow step and click presets. */
const SPLIT_NARROW = 35;
const SPLIT_WIDE = 65;
const SPLIT = {
  max: 75,
  min: 25,
  presets: [SPLIT_NARROW, SPLIT_START, SPLIT_WIDE],
  step: 2,
} as const;
const PERCENT = 100;

/** What the split handle shows and reports. */
interface SplitHandleProps {
  /** The table's share of the width, in percent, and what a resize does. */
  readonly share: number;
  readonly onShare: (share: number) => void;
  /** Whether the globe is beside the table, which names the handle. */
  readonly globe: boolean;
  /** The id of the table's pane, which the handle resizes. */
  readonly controls: string;
  /** The page's width in pixels, read when a drag moves. */
  readonly width: () => number;
}

/**
 * The handle between the table and the map or globe, which sets the table's share of the
 * width.
 * @param props The share, what a resize does, and the page's width.
 * @returns The handle.
 */
function SplitHandle(props: SplitHandleProps): JSX.Element {
  const messages = useMessages();
  return (
    <ResizeHandle
      label={messages.splitLabel(props.globe)}
      along="width"
      kind="split-handle"
      controls={props.controls}
      value={props.share}
      {...SPLIT}
      pixelsPerUnit={() => props.width() / PERCENT}
      valueText={messages.percent(Math.round(props.share))}
      onResize={props.onShare}
    />
  );
}

export { SplitHandle };
