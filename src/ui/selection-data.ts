/**
 * What the visitor has open: a city, a country view, or a city opened from a country view
 * (both set: the country's column stays marked). Nothing set means the opening view.
 */
interface Selection {
  readonly cityId?: string;
  readonly sourceId?: string;
}

/** Where the selection lives: the page's URL, read and written by the caller. */
interface SelectionStore {
  readonly selection: () => Selection;
  readonly setSelection: (next: Selection) => void;
}

export type { Selection, SelectionStore };
