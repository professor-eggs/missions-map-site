import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import type { IconDrawing } from "@/ui/icon-drawing.ts";
import { Icon } from "@/ui/icon.tsx";
import { prefersReducedMotion } from "@/ui/reduced-motion.ts";

/** How far each tile behind the front one peeks out, in pixels. */
const STEP_PX = 3;
/** The tween's length: a plain linear move, 0.7 times the speed of the first 240 ms trial (Xavier, 2026-12-02). */
const TWEEN_MS = 340;
/** Where the leaving tile lifts to before it drops to the back. */
const LIFT = "translate(-3px, -9px) rotate(-3deg)";
const LIFT_AT = 0.4;

/** One option of a stack toggle. */
interface StackOption {
  readonly key: string;
  readonly icon: IconDrawing;
}

/** What a stack toggle needs. */
interface StackToggleProps {
  readonly options: readonly StackOption[];
  readonly current: string;
  readonly label: string;
  readonly onNext: () => void;
}

/**
 * Where a tile sits for a place in the line (0 is the front).
 * @param place The place.
 * @returns The CSS transform.
 */
function placed(place: number): string {
  return `translate(${String(place * STEP_PX)}px, ${String(place * STEP_PX)}px)`;
}

/**
 * The keyframes that carry one tile from where it is now to its new place. The old front tile
 * lifts off, drops behind the others and settles at the back; the rest slide one step forward.
 * @param from The tile's transform on screen now.
 * @param place Its new place.
 * @param count How many tiles there are.
 * @returns The keyframes.
 */
function tween(from: string, place: number, count: number): Keyframe[] {
  if (place === count - 1) {
    return [
      { offset: 0, transform: from, zIndex: count + 1 },
      { offset: LIFT_AT, transform: LIFT, zIndex: count + 1 },
      { offset: LIFT_AT, transform: LIFT, zIndex: 0 },
      { offset: 1, transform: placed(place), zIndex: 0 },
    ];
  }
  // The incoming front tile is on top from the start.
  const layer = place === 0 ? count + 1 : count - place;
  return [
    { offset: 0, transform: from, zIndex: layer },
    { offset: 1, transform: placed(place), zIndex: layer },
  ];
}

/**
 * A tile's place in the line when one option is in front (0 is the front).
 * @param options The options, in cycle order.
 * @param key The tile's option.
 * @param front The option in front.
 * @returns The place.
 */
function placeOf(options: readonly StackOption[], key: string, front: string): number {
  const index = options.findIndex((option) => option.key === key);
  const frontIndex = options.findIndex((option) => option.key === front);
  return (index - frontIndex + options.length) % options.length;
}

/**
 * Where every tile is on screen right now, mid-tween included, after which the running tweens
 * stop: the next tween starts from there, so fast clicks never jump.
 * @param tiles The tiles, by option.
 * @returns Each tile's current transform.
 */
function freeze(tiles: () => ReadonlyMap<string, HTMLElement>): ReadonlyMap<string, string> {
  const starts = new Map<string, string>();
  for (const [key, tile] of tiles()) {
    const { transform } = getComputedStyle(tile);
    starts.set(key, transform === "none" ? placed(0) : transform);
    for (const running of tile.getAnimations()) {
      running.cancel();
    }
  }
  return starts;
}

/**
 * Tweens every tile from where it was to its place behind the new front option.
 * @param tiles The tiles, by option.
 * @param starts Where each tile was.
 * @param places Each tile's new place.
 */
function tweenAll(
  tiles: () => ReadonlyMap<string, HTMLElement>,
  starts: ReadonlyMap<string, string>,
  places: ReadonlyMap<string, number>,
): void {
  for (const [key, tile] of tiles()) {
    const frames = tween(starts.get(key) ?? placed(0), places.get(key) ?? 0, places.size);
    tile.animate(frames, { duration: TWEEN_MS, easing: "linear" });
  }
}

/**
 * A setting shown as a stack of option tiles: the current option in front, the others peeking
 * out behind it. A click moves to the next option; each tile tweens linearly from wherever it
 * is on screen, so fast clicks retarget instead of jumping. No motion under reduced motion.
 * @param props The options, the current one, the label and what to do on a click.
 * @returns The button.
 */
function StackToggle(props: StackToggleProps): JSX.Element {
  const found = new Map<string, HTMLElement>();
  function tiles(): ReadonlyMap<string, HTMLElement> {
    return found;
  }
  function click(): void {
    const { current: leaving, options } = props;
    const starts = freeze(tiles);
    props.onNext();
    const next = options[(placeOf(options, leaving, options[0]?.key ?? "") + 1) % options.length];
    const places = new Map(
      options.map((option) => [option.key, placeOf(options, option.key, next?.key ?? leaving)]),
    );
    if (!prefersReducedMotion()) {
      tweenAll(tiles, starts, places);
    }
  }
  return (
    <button
      type="button"
      class="stack"
      aria-label={props.label}
      title={props.label}
      style={{ "--n": String(props.options.length) }}
      onClick={click}
    >
      <For each={props.options}>
        {(option) => (
          <span
            ref={(tile) => {
              found.set(option.key, tile);
            }}
            class={{ front: placeOf(props.options, option.key, props.current) === 0, tile: true }}
            style={{
              transform: placed(placeOf(props.options, option.key, props.current)),
              "z-index": String(
                props.options.length - placeOf(props.options, option.key, props.current),
              ),
            }}
            aria-hidden="true"
          >
            <Icon drawing={option.icon} />
          </span>
        )}
      </For>
    </button>
  );
}

export { StackToggle };
