/** Where the table's pane is scrolled, measured as it scrolls. */
interface TableScroll {
  /** How far the table has scrolled from its top, in pixels. */
  readonly top: number;
  /** How far it can scroll in all, in pixels. */
  readonly room: number;
  /** The title's height while it shows, in pixels: what folding it gives back to the table. */
  readonly title: number;
  /** The title block's own height, in pixels: how far the fold slides the page up. */
  readonly titleRow: number;
}

/** How far the table scrolls, in pixels, before the title folds away. */
const FOLD_AFTER = 40;
/** How near its top the table must come back, in pixels, before the title returns. */
const UNFOLD_BEFORE = 4;

/**
 * Whether the title should be folded on phones (Xavier, 2026-12-06, layout E). It folds once the
 * table has scrolled past FOLD_AFTER, and only when the table has more room left than the title
 * gives back plus FOLD_AFTER, so the fold never clamps the scroll back to the top (which would
 * unfold the title again and loop). It returns near the top. In between, nothing changes, so a
 * scroll that rests there does not flicker the title.
 * @param folded Whether the title is folded now.
 * @param scroll Where the table is scrolled, and the title's height.
 * @returns Whether it should be folded.
 */
function titleFold(folded: boolean, scroll: TableScroll): boolean {
  if (scroll.top < UNFOLD_BEFORE) {
    return false;
  }
  if (scroll.top > FOLD_AFTER && scroll.room > scroll.title + FOLD_AFTER) {
    return true;
  }
  return folded;
}

export { titleFold };
export type { TableScroll };
