import type { Selection } from "@/ui/selection-data.ts";
import type { TableScroll } from "@/ui/title-fold.ts";

/**
 * The home page's settings, held by the site's frame so they stay as the visitor left them
 * while reading About: the map or the globe, flags or names on the columns, and the sizes of
 * the table and its City column.
 */
interface HomeSettings {
  /** Whether the globe shows, rather than the flat map: on home from the address, elsewhere as it was left. */
  readonly globe: () => boolean;
  /** Opens a selection on home, in the view showing now. */
  readonly open: (selection: Selection) => void;
  /**
   * The header's About switch: from About, back to home as it was left; from any other page, to
   * About. Held here because it needs the remembered selection and view.
   */
  readonly toggleAbout: () => void;
  /** Switches between the map and the globe, keeping what is open. */
  readonly toggleGlobe: () => void;
  readonly showNames: () => boolean;
  readonly toggleNames: () => void;
  /** The table's share of the width, in percent. */
  readonly split: () => number;
  readonly setSplit: (share: number) => void;
  /** The map's height on phones, as a share of the screen's height in percent. */
  readonly mapHeight: () => number;
  readonly setMapHeight: (height: number) => void;
  /**
   * Whether the title is folded away on phones: it folds once the table scrolls down and comes
   * back at the table's top (Xavier, 2026-12-06, layout E).
   */
  readonly titleFolded: () => boolean;
  /** The title block's height in pixels, as the header measures it: how far the fold slides. */
  readonly titleRow: () => number;
  readonly setTitleRow: (height: number) => void;
  /** Tells the settings where the table is scrolled and how tall the title is. */
  readonly onTableScroll: (scroll: TableScroll) => void;
  /** The City column's width, in pixels. */
  readonly cityWidth: () => number;
  readonly setCityWidth: (width: number) => void;
}

export type { HomeSettings };
