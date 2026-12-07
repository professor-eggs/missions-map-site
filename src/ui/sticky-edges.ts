/** Below this much room for cities between the pinned edges, region headings scroll away. */
const ROOM_FOR_CITIES = 100;

/**
 * The table pane's height left between the pinned header and the pinned totals row.
 * @param table The table, as a getter.
 * @returns The height, in pixels.
 */
function roomForCities(table: () => HTMLTableElement): number {
  const found = table();
  const pane = found.parentElement?.clientHeight ?? 0;
  return pane - (found.tHead?.offsetHeight ?? 0) - (found.tFoot?.offsetHeight ?? 0);
}

/**
 * Decides whether region headings pin under the header, and writes a pinned heading's height.
 * They pin only when the pane keeps room for a couple of cities below the header, the heading
 * and the totals row; in a short pane (a phone in landscape, a map dragged tall, names in the
 * header) they scroll with their rows. The pane's height is watched, so the decision and the
 * focus margin it sets always agree.
 * @param table The table, as a getter.
 */
function measureRegion(table: () => HTMLTableElement): void {
  const found = table();
  const height = found.querySelector<HTMLElement>("tr.region > th")?.offsetHeight ?? 0;
  const pinned = height > 0 && roomForCities(table) - height >= ROOM_FOR_CITIES;
  found.dataset["regions"] = pinned ? "pinned" : "scrolling";
  found.style.setProperty("--region-h", `${String(pinned ? height : 0)}px`);
}

/**
 * Writes the pinned Total column's width and the pinned totals row's height.
 * @param table The table, as a getter.
 */
function measureTotals(table: () => HTMLTableElement): void {
  const found = table();
  const cells = found.tHead?.rows[0]?.cells;
  const total = cells?.item(cells.length - 1);
  found.style.setProperty("--total-w", `${String(total?.offsetWidth ?? 0)}px`);
  found.style.setProperty("--foot-h", `${String(found.tFoot?.offsetHeight ?? 0)}px`);
}

/**
 * Writes the sticky header's height, the sticky city column's width, the pinned Total column's
 * width, the pinned totals row's height and a pinned region heading's height onto the table as
 * `--head-h`, `--city-w`, `--total-w`, `--foot-h` and `--region-h`, so an element that takes
 * focus scrolls clear of them instead of hiding underneath (WCAG 2.4.11). They change: the
 * header grows when columns show names.
 * @param table The table, as a getter.
 */
function measure(table: () => HTMLTableElement | undefined): void {
  const found = table();
  const corner = found?.tHead?.rows[0]?.cells[0];
  if (found?.tHead && corner) {
    found.style.setProperty("--head-h", `${found.tHead.offsetHeight}px`);
    found.style.setProperty("--city-w", `${corner.offsetWidth}px`);
    measureTotals(() => found);
    measureRegion(() => found);
  }
}

/**
 * What to watch for size changes: the header, the corner (the City column's handle changes its
 * width without resizing the header), the totals row, the first region heading (each is one line
 * of the same height, so it stands for all of them) and the pane, whose height decides whether
 * the headings pin.
 * @param table The table, as a getter.
 * @returns The elements in the page.
 */
function watchedEdges(table: () => HTMLTableElement | undefined): readonly Element[] {
  const found = table();
  const watched = [
    found?.tHead,
    found?.tHead?.rows[0]?.cells[0],
    found?.tFoot,
    found?.querySelector("tr.region"),
    found?.parentElement,
  ];
  return watched.filter((element): element is Element => element instanceof Element);
}

/**
 * Keeps the five measures up to date while the table is in the page.
 * @param table The table, as a getter.
 * @returns What stops watching.
 */
function watchStickyEdges(table: () => HTMLTableElement | undefined): () => void {
  const resized = new ResizeObserver(() => {
    measure(table);
  });
  for (const watched of watchedEdges(table)) {
    resized.observe(watched);
  }
  return (): void => {
    resized.disconnect();
  };
}

export { watchStickyEdges };
