import type { JSX } from "@solidjs/web";

/** What a resize handle shows and reports. */
interface ResizeHandleProps {
  readonly label: string;
  /**
   * What the handle resizes: a width (a vertical line, dragged and keyed left and right) or a
   * height (a horizontal line, dragged and keyed up and down).
   */
  readonly along: "width" | "height";
  /** The handle's own class, which the style sheet places and shows it by. */
  readonly kind: string;
  /** The size now, its limits, and how far an arrow key moves it, in the handle's own unit. */
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** The sizes a click (a press without a drag) steps through, smallest first. */
  readonly presets: readonly number[];
  /** The id of the area the handle resizes. */
  readonly controls: string;
  /** Pixels per unit, read when a drag moves (a share of a width changes with the window). */
  readonly pixelsPerUnit: () => number;
  /** The size in words, for screen readers. */
  readonly valueText: string;
  readonly onResize: (value: number) => void;
}

/**
 * Where a key moves the handle: the arrows by a step, Home and End to the limits.
 * @param key The key.
 * @param handle The handle's size, limits and step.
 * @returns The new size, or false for a key that does not move it.
 */
function keyTarget(
  key: string,
  handle: Pick<ResizeHandleProps, "along" | "value" | "step" | "min" | "max">,
): number | false {
  const [less, more] =
    handle.along === "width" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
  const targets: ReadonlyMap<string, number> = new Map([
    [less, handle.value - handle.step],
    [more, handle.value + handle.step],
    ["End", handle.max],
    ["Home", handle.min],
  ]);
  return targets.get(key) ?? false;
}

/** How far a press may wander, in pixels, and still count as a click rather than a drag. */
const CLICK_SLOP = 4;

/**
 * The preset after a size: the first one larger, or the smallest after the largest.
 * @param presets The presets, smallest first.
 * @param value The size now.
 * @returns The next size.
 */
function nextPreset(presets: readonly number[], value: number): number {
  return presets.find((preset) => preset > value + Number.EPSILON) ?? presets[0] ?? value;
}

/**
 * The handle's separator role and value, as the ARIA window splitter pattern asks.
 * @param handle The handle.
 * @returns The attributes.
 */
function separatorOf(handle: ResizeHandleProps): JSX.HTMLAttributes<HTMLDivElement> {
  return {
    "aria-controls": handle.controls,
    "aria-label": handle.label,
    "aria-orientation": handle.along === "width" ? "vertical" : "horizontal",
    "aria-valuemax": handle.max,
    "aria-valuemin": handle.min,
    "aria-valuenow": Math.round(handle.value),
    "aria-valuetext": handle.valueText,
    role: "separator",
    tabindex: "0",
    title: handle.label,
  };
}

/**
 * Where a pointer is along the handle's axis.
 * @param along What the handle resizes.
 * @param event The pointer's position.
 * @returns The position, in pixels.
 */
function positionOf(
  along: ResizeHandleProps["along"],
  event: Readonly<{ clientX: number; clientY: number }>,
): number {
  return along === "width" ? event.clientX : event.clientY;
}

/**
 * A handle between two areas, side by side or one above the other, that a drag, the arrow keys (Home and End for the
 * limits) or a click resizes. A click steps through preset sizes, so one tap or one press of a
 * pointer without dragging resizes too (WCAG 2.5.7); a press that wanders past a few pixels is
 * a drag, even if it comes back. Only the main button acts (a touch or a pen tip reports it
 * too), so a right or middle click keeps its own meaning. It is a focusable separator with its
 * value, as the ARIA window splitter pattern asks.
 * @param props The label, the size and its limits, and what a resize does.
 * @returns The handle.
 */
function ResizeHandle(props: ResizeHandleProps): JSX.Element {
  const drag = { active: false, from: 0, moved: false, start: 0 };
  function resize(value: number): void {
    props.onResize(Math.min(props.max, Math.max(props.min, value)));
  }
  return (
    <div
      class={`resize-handle ${props.kind}`}
      {...separatorOf(props)}
      onPointerDown={(event) => {
        if (event.button === 0) {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          Object.assign(drag, {
            active: true,
            from: props.value,
            start: positionOf(props.along, event),
          });
        }
      }}
      onPointerMove={(event) => {
        if (drag.active) {
          const moved = positionOf(props.along, event) - drag.start;
          drag.moved ||= Math.abs(moved) >= CLICK_SLOP;
          resize(drag.from + moved / props.pixelsPerUnit());
        }
      }}
      onPointerUp={() => {
        if (drag.active && !drag.moved) {
          resize(nextPreset(props.presets, drag.from));
        }
        Object.assign(drag, { active: false, moved: false });
      }}
      onPointerCancel={() => {
        Object.assign(drag, { active: false, moved: false });
      }}
      onKeyDown={(event) => {
        const target = keyTarget(event.key, props);
        if (target !== false) {
          event.preventDefault();
          resize(target);
        }
      }}
    />
  );
}

export { nextPreset, ResizeHandle };
