import { zoomIdentity } from "d3-zoom";

import { prefersReducedMotion } from "@/ui/reduced-motion.ts";

import { animateTo } from "./animate-view.ts";
import {
  cityZoom,
  countryZoom,
  maxZoom,
  startTransform,
  transformTo,
  worldZoom,
} from "./camera.ts";
import { restingDotY } from "./card-placement.ts";
import { dotsOf, isPhone, placeOpenCard, redraw } from "./map-controller.ts";
import { dotAt } from "./map-dots.ts";
import type { MapAim, ViewOf } from "./map-view.ts";
import { WORLD_WIDTH } from "./projection.ts";
import type { ZoomTransform } from "./zoom-transform.ts";

/** The camera's move to a city or country (approved moodboard). */
const MOVE_MS = 850;
/** The card opens as the camera settles, this long into the move. */
const OPEN_AT_MS = 560;
/** A + or − press. */
const STEP_MS = 250;
const STEP_FACTOR = 1.6;
/** Back to the Caribbean. */
const RESET_MS = 900;
/** How far from a dot a click still picks it, in pixels. */
const PICK_REACH = 14;
/** On a phone the card is a bottom sheet, so the city rests in the upper third. */
const PHONE_DOT_SHARE = 0.32;
/** How far north and south the map pans, as a share of the world's half-height. */
const PAN_LIMIT = 0.95;
const HALF = 0.5;

/**
 * Matches the canvas to its pane and the device's pixel ratio, and limits zoom and panning
 * to the world.
 * @param view The map.
 * @param pane The pane's size in CSS pixels.
 */
function resize(view: ViewOf, pane: Readonly<{ width: number; height: number }>): void {
  const state = view();
  state.size = { height: Math.max(1, pane.height), width: Math.max(1, pane.width) };
  state.ratio = globalThis.devicePixelRatio || 1;
  if (state.canvas) {
    state.canvas.width = Math.round(state.size.width * state.ratio);
    state.canvas.height = Math.round(state.size.height * state.ratio);
  }
  const half = WORLD_WIDTH * HALF;
  state.zoom.scaleExtent([worldZoom(state.size), maxZoom(state.size)]).translateExtent([
    [-half, -half * PAN_LIMIT],
    [half, half * PAN_LIMIT],
  ]);
}

/**
 * Keeps a camera target inside the world, as d3's own drag and wheel do: setting a transform
 * directly skips that step.
 * @param view The map.
 * @param target Where the camera would go.
 * @returns The target, held inside the pan limits.
 */
function bounded(view: ViewOf, target: ZoomTransform): ZoomTransform {
  const { size, zoom } = view();
  return zoom.constrain()(
    target,
    [
      [0, 0],
      [size.width, size.height],
    ],
    zoom.translateExtent(),
  );
}

/**
 * Closes the card straight away (it reopens when the camera settles).
 * @param view The map.
 */
function closeCard(view: ViewOf): void {
  const state = view();
  globalThis.clearTimeout(state.timer);
  state.card?.classList.remove("open");
  // A closed or not-yet-open card stays out of the tab order and the accessibility tree.
  state.card?.toggleAttribute("inert", true);
}

/**
 * Opens the card where it belongs and moves focus to its heading, so keyboard and screen
 * reader users land in it rather than at the end of the table.
 * @param view The map.
 */
function openCard(view: ViewOf): void {
  placeOpenCard(view);
  const { card } = view();
  card?.classList.add("open");
  card?.toggleAttribute("inert", false);
  // A switch from the globe back to the map redraws the card; focus stays where it was.
  if (view().content()?.quiet === true) {
    return;
  }
  // In the one-column layout (phones, or a desktop zoomed to 400%) the card can be off screen.
  card?.querySelector<HTMLElement>("#card-title")?.focus({ preventScroll: !isPhone() });
}

/**
 * Remembers what had focus outside the card, to hand it back when the card closes.
 * @param view The map.
 */
function rememberFocus(view: ViewOf): void {
  const state = view();
  const active = document.activeElement;
  const inCard = state.card?.contains(active) === true;
  if (active instanceof HTMLElement && active !== document.body && !inCard) {
    state.returnFocus = active;
  }
}

/**
 * After the card closes, hands focus back to what opened it if focus was in the card (or was
 * lost with it).
 * @param view The map.
 */
function restoreFocus(view: ViewOf): void {
  const { card, returnFocus } = view();
  const active = document.activeElement;
  const lost = active === null || active === document.body || card?.contains(active) === true;
  if (lost && returnFocus?.isConnected === true) {
    returnFocus.focus({ preventScroll: !isPhone() });
  }
}

/**
 * Where the camera puts what it holds: the point sits where its card fits. On a phone the card
 * is a bottom sheet, so the point rests in the upper third.
 * @param view The map.
 * @param aim What the camera holds.
 * @returns The transform.
 */
function aimed(view: ViewOf, aim: MapAim): ZoomTransform {
  const { card, size } = view();
  const restY = isPhone()
    ? size.height * PHONE_DOT_SHARE
    : restingDotY(card?.offsetHeight ?? 0, size.height);
  return bounded(view, transformTo(aim.anchor, [size.width * HALF, restY], aim.scale));
}

/**
 * Moves the camera so the point sits where its card fits, and opens the card as it settles.
 * @param view The map.
 * @param anchor The point the card hangs from, [longitude, latitude].
 * @param kind Whether a city or a country opened, which sets the zoom.
 */
function moveTo(view: ViewOf, anchor: readonly [number, number], kind: "city" | "country"): void {
  const state = view();
  const { size, transform } = state;
  const scale = kind === "city" ? cityZoom(size, transform.k) : countryZoom(size);
  state.aim = { anchor, scale, until: performance.now() + MOVE_MS };
  animateTo(view, aimed(view, state.aim), MOVE_MS);
  state.timer = globalThis.setTimeout(
    () => {
      openCard(view);
    },
    prefersReducedMotion() ? 0 : OPEN_AT_MS,
  );
}

/**
 * Aims the camera again after the map changed size (on phones it grows as a card opens, and the
 * visitor can drag its height), so the open city or country stays where its card fits. A move
 * still running lands in the time it had left; a settled view follows at once.
 * @param view The map.
 */
function reaim(view: ViewOf): void {
  const { aim } = view();
  if (aim) {
    animateTo(view, aimed(view, aim), aim.until - performance.now());
  }
}

/**
 * Stops holding the camera on what opened: the visitor moved the map, or it moved elsewhere.
 * @param view The map.
 */
function letGo(view: ViewOf): void {
  delete view().aim;
}

/**
 * Presents what just opened: the old card closes where it is, the camera moves so the city
 * (or the country's capital) sits where its card fits, and the new card opens as the camera
 * settles (the approved moodboard's hand-off). A newer click cancels a pending opening, so
 * fast clicks never stack.
 * @param view The map.
 */
function present(view: ViewOf): void {
  letGo(view);
  rememberFocus(view);
  closeCard(view);
  const state = view();
  const target = state.content()?.target;
  if (!target) {
    redraw(view);
    restoreFocus(view);
    return;
  }
  const { anchor } = target;
  if (anchor) {
    moveTo(view, anchor, target.zoom);
  } else {
    openCard(view);
  }
}

/**
 * Zooms one step in or out, keeping the middle of the map where it is.
 * @param view The map.
 * @param direction 1 to zoom in, -1 to zoom out.
 */
function zoomStep(view: ViewOf, direction: 1 | -1): void {
  letGo(view);
  const { size, transform, zoom } = view();
  const [lowest, highest] = zoom.scaleExtent();
  const scale = Math.min(highest, Math.max(lowest, transform.k * STEP_FACTOR ** direction));
  const middle: [number, number] = [size.width * HALF, size.height * HALF];
  const [pointX, pointY] = transform.invert(middle);
  const target = zoomIdentity
    .translate(middle[0] - pointX * scale, middle[1] - pointY * scale)
    .scale(scale);
  animateTo(view, bounded(view, target), STEP_MS);
}

/**
 * Pans one step by keyboard: the map moves the way the arrow points.
 * @param view The map.
 * @param step How far to move the world, [right, down] in pixels.
 */
function panStep(view: ViewOf, step: readonly [number, number]): void {
  letGo(view);
  const { transform } = view();
  const target = zoomIdentity
    .translate(transform.x - step[0], transform.y - step[1])
    .scale(transform.k);
  animateTo(view, bounded(view, target), STEP_MS);
}

/**
 * Goes back to the opening view of the Caribbean.
 * @param view The map.
 */
function resetView(view: ViewOf): void {
  letGo(view);
  closeCard(view);
  animateTo(view, startTransform(view().size), RESET_MS);
}

/**
 * The city under a click, if any.
 * @param view The map.
 * @param point The click, [left, top] in map pixels.
 * @returns The city id, or undefined.
 */
function pickAt(view: ViewOf, point: readonly [number, number]): string | undefined {
  return dotAt(dotsOf(view), point, PICK_REACH);
}

export { letGo, panStep, pickAt, present, reaim, resetView, resize, zoomStep };
