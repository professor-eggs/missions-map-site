import type { JSX } from "@solidjs/web";
import { onSettled } from "solid-js";

import { prefersReducedMotion } from "@/ui/reduced-motion.ts";

/** The thumb never gets shorter than this, so it stays easy to grab. */
const MIN_THUMB_PX = 24;
/** A click on the track pages by this share of the visible height. */
const PAGE_SHARE = 0.9;

/** The three parts of the scroll bar, found once they are in the page. */
interface Parts {
  list?: HTMLUListElement;
  track?: HTMLDivElement;
  thumb?: HTMLDivElement;
}

/**
 * The helpers below take the parts through a getter: DOM elements are mutable objects, and
 * the lint rules only accept read-only parameters.
 */
type PartsOf = () => Parts;

/**
 * Sizes and moves the thumb to match the list's scroll position, and hides the track when
 * the list does not overflow.
 * @param parts The scroll bar's parts.
 */
function update(parts: PartsOf): void {
  const { list, thumb, track } = parts();
  if (!list || !thumb || !track) {
    return;
  }
  const { clientHeight, scrollHeight, scrollTop } = list;
  track.hidden = scrollHeight <= clientHeight + 1;
  if (track.hidden) {
    return;
  }
  const height = Math.max(MIN_THUMB_PX, (clientHeight / scrollHeight) * clientHeight);
  const travel = (scrollTop / (scrollHeight - clientHeight)) * (clientHeight - height);
  thumb.style.height = `${String(height)}px`;
  thumb.style.transform = `translateY(${String(travel)}px)`;
}

/**
 * Lets the thumb be dragged: the list follows the pointer until it is released.
 * @param parts The scroll bar's parts.
 * @param pointerId The pointer that pressed the thumb.
 * @param startY Where it pressed, in viewport pixels.
 */
function drag(parts: PartsOf, pointerId: number, startY: number): void {
  const { list, thumb } = parts();
  if (!list || !thumb) {
    return;
  }
  const startTop = list.scrollTop;
  const ratio = list.scrollHeight / list.clientHeight;
  thumb.setPointerCapture(pointerId);
  thumb.classList.add("held");
  const controller = new AbortController();
  thumb.addEventListener(
    "pointermove",
    (event) => {
      list.scrollTop = startTop + (event.clientY - startY) * ratio;
    },
    { signal: controller.signal },
  );
  const held = thumb;
  function release(): void {
    held.classList.remove("held");
    controller.abort();
  }
  // A touch can be cancelled or lose capture (a system gesture, the card closing mid-drag).
  for (const end of ["pointerup", "pointercancel", "lostpointercapture"]) {
    thumb.addEventListener(end, release, { signal: controller.signal });
  }
}

/**
 * Pages the list up or down when the track itself (not the thumb) is clicked.
 * @param parts The scroll bar's parts.
 * @param onTrack Whether the click landed on the track itself rather than the thumb.
 * @param clickY Where it landed, in viewport pixels.
 */
function page(parts: PartsOf, onTrack: boolean, clickY: number): void {
  const { list, thumb } = parts();
  if (!list || !thumb || !onTrack) {
    return;
  }
  const direction = clickY > thumb.getBoundingClientRect().top ? 1 : -1;
  list.scrollBy({
    behavior: prefersReducedMotion() ? "instant" : "smooth",
    top: direction * list.clientHeight * PAGE_SHARE,
  });
}

/**
 * Keeps the bar in step with the list's size and content once it is in the page.
 * @param parts The scroll bar's parts.
 * @returns What stops watching.
 */
function watch(parts: PartsOf): () => void {
  const { list } = parts();
  const resized = new ResizeObserver(() => {
    update(parts);
  });
  const changed = new MutationObserver(() => {
    update(parts);
  });
  if (list) {
    update(parts);
    resized.observe(list);
    changed.observe(list, { childList: true, subtree: true });
  }
  return (): void => {
    resized.disconnect();
    changed.disconnect();
  };
}

/**
 * A list with its own scroll bar. The system's bar can be an overlay that appears only while
 * scrolling, so people without a wheel or trackpad would never see it; this one is always
 * there when the list overflows, faint at rest and full on hover or focus (Xavier, 2026-12-02).
 * It is a pointer aid only: keyboard and screen reader users scroll the list itself.
 * @param props The list's class, and its items as a function (so the props stay read-only).
 * @returns The list and its scroll bar.
 */
function ScrollList(props: Readonly<{ class?: string; items: () => JSX.Element }>): JSX.Element {
  const found: Parts = {};
  function parts(): Parts {
    return found;
  }
  onSettled(() => watch(parts));
  return (
    <div class="scroll-box">
      <ul
        class={props.class}
        ref={(list) => {
          found.list = list;
        }}
        onScroll={() => {
          update(parts);
        }}
      >
        {props.items()}
      </ul>
      <div
        class="scroll-track"
        ref={(track) => {
          found.track = track;
        }}
        aria-hidden="true"
        hidden
        onClick={(event) => {
          page(parts, event.target === event.currentTarget, event.clientY);
        }}
      >
        <div
          class="scroll-thumb"
          ref={(thumb) => {
            found.thumb = thumb;
          }}
          onPointerDown={(event) => {
            event.preventDefault();
            drag(parts, event.pointerId, event.clientY);
          }}
        />
      </div>
    </div>
  );
}

export { ScrollList };
