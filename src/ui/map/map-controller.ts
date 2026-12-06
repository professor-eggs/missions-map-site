import { screenOf } from "./camera.ts";
import { placeCard } from "./card-placement.ts";
import { drawMap } from "./draw-map.ts";
import { mapDots } from "./map-dots.ts";
import type { ViewOf } from "./map-view.ts";

/** The phone layout's breakpoint; keep it in step with the @media rule in src/ui/styles.css. */
const PHONE_QUERY = "(max-width: 820px)";

/**
 * Whether the page is in its phone layout, where the card is a bottom sheet.
 * @returns True on a phone-sized window.
 */
function isPhone(): boolean {
  return typeof globalThis.matchMedia === "function" && globalThis.matchMedia(PHONE_QUERY).matches;
}

/**
 * The dots for the current view.
 * @param view The map.
 * @returns The dots.
 */
function dotsOf(view: ViewOf): ReturnType<typeof mapDots> {
  const { content, size, transform } = view();
  const shown = content();
  if (!shown) {
    return [];
  }
  const { activeId, cities, sourceId } = shown;
  return mapDots({
    cities,
    size,
    transform,
    ...(typeof activeId === "string" ? { activeId } : {}),
    ...(typeof sourceId === "string" ? { sourceId } : {}),
  });
}

/**
 * Draws the current frame.
 * @param view The map.
 */
function redraw(view: ViewOf): void {
  const { canvas, colours, content, ratio, size, transform } = view();
  const context = canvas?.getContext("2d");
  const shown = content();
  if (!context || !shown) {
    return;
  }
  const { home, shapes } = shown;
  drawMap(() => context, {
    colours: colours(),
    dots: dotsOf(view),
    ratio,
    shapes,
    size,
    transform,
    ...(home ? { home: screenOf(transform, home[0], home[1]) } : {}),
  });
}

/**
 * Hangs the open card from its point, above it or below it, inside the map. On a phone, or
 * with no point, the stylesheet places it instead (bottom sheet or docked).
 * @param view The map.
 */
function placeOpenCard(view: ViewOf): void {
  const { card, content, size, transform } = view();
  const anchor = content()?.target?.anchor;
  if (!card) {
    return;
  }
  card.classList.toggle("docked", !anchor);
  if (!anchor || isPhone()) {
    card.style.removeProperty("left");
    card.style.removeProperty("top");
    return;
  }
  const [dotX, dotY] = screenOf(transform, anchor[0], anchor[1]);
  const placed = placeCard({
    cardHeight: card.offsetHeight,
    cardWidth: card.offsetWidth,
    dotX,
    dotY,
    mapWidth: size.width,
  });
  card.classList.toggle("below", placed.below);
  card.style.setProperty("--origin-x", `${String(placed.originX)}px`);
  card.style.left = `${String(placed.left)}px`;
  card.style.top = `${String(placed.top)}px`;
}

export { dotsOf, isPhone, placeOpenCard, redraw };
