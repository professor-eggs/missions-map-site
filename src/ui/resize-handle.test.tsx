import { render } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import { nextPreset, ResizeHandle } from "@/ui/resize-handle.tsx";

const NARROW = 35;
const START = 50;
const WIDE = 65;
const MAX = 75;
const MIN = 25;
const STEP = 2;
const PRESETS = [NARROW, START, WIDE] as const;
const BETWEEN = 40;
const PRESS_AT = 10;
const DRAG_TO = 140;

/**
 * Renders a handle at the middle preset.
 * @param onResize What a resize reports to.
 * @param along What the handle resizes.
 * @returns The handle and what removes it.
 */
function showHandle(
  onResize: (value: number) => void,
  along: "width" | "height" = "width",
): { handle: Element; dispose: () => void } {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <ResizeHandle
        label="Width"
        along={along}
        kind="test-handle"
        controls="pane"
        value={START}
        min={MIN}
        max={MAX}
        step={STEP}
        presets={PRESETS}
        pixelsPerUnit={() => 1}
        valueText="50%"
        onResize={onResize}
      />
    ),
    host,
  );
  const handle = host.querySelector(".resize-handle");
  if (!handle) {
    throw new Error("no handle");
  }
  return {
    dispose: (): void => {
      dispose();
      host.remove();
    },
    handle,
  };
}

/**
 * Presses and releases a pointer on the handle.
 * @param handle The handle, as a getter.
 * @param from Where the press starts, in pixels.
 * @param to Where it is released.
 */
function press(handle: () => Element, from: number, to: number): void {
  handle().dispatchEvent(
    new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: from }),
  );
  handle().dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: to }));
  handle().dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: to }));
}

describe("resize handle", () => {
  it("steps to the next preset, round to the smallest after the largest", () => {
    expect.hasAssertions();
    expect(nextPreset(PRESETS, START)).toBe(WIDE);
    expect(nextPreset(PRESETS, WIDE)).toBe(NARROW);
    expect(nextPreset(PRESETS, BETWEEN)).toBe(START);
  });

  it("resizes on a single click without a drag, and drags within its limits", () => {
    expect.hasAssertions();
    Object.defineProperty(Element.prototype, "setPointerCapture", {
      configurable: true,
      value: vi.fn<() => void>(),
    });
    const onResize = vi.fn<(value: number) => void>();
    const { dispose, handle } = showHandle(onResize);
    press(() => handle, PRESS_AT, PRESS_AT + 1);
    expect(onResize).toHaveBeenLastCalledWith(WIDE);
    press(() => handle, PRESS_AT, DRAG_TO);
    expect(onResize).toHaveBeenLastCalledWith(MAX);
    expect(handle.getAttribute("aria-controls")).toBe("pane");
    dispose();
    Reflect.deleteProperty(Element.prototype, "setPointerCapture");
  });
});

describe("resize handle input", () => {
  it("ignores other buttons, and a drag that comes back is not a click", () => {
    expect.hasAssertions();
    Object.defineProperty(Element.prototype, "setPointerCapture", {
      configurable: true,
      value: vi.fn<() => void>(),
    });
    const onResize = vi.fn<(value: number) => void>();
    const { dispose, handle } = showHandle(onResize);
    handle.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 2, clientX: 0 }));
    handle.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, button: 2, clientX: 0 }));
    expect(onResize).not.toHaveBeenCalled();
    handle.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: PRESS_AT }),
    );
    handle.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: DRAG_TO }));
    handle.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: PRESS_AT }));
    handle.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: PRESS_AT }));
    expect(onResize).toHaveBeenLastCalledWith(START);
    dispose();
    Reflect.deleteProperty(Element.prototype, "setPointerCapture");
  });

  it("moves by a step on the arrows, to the limits on Home and End, and ignores other keys", () => {
    expect.hasAssertions();
    const onResize = vi.fn<(value: number) => void>();
    const { dispose, handle } = showHandle(onResize);
    const moves = ["ArrowRight", "ArrowLeft", "Home", "End"].map((key) => {
      const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key });
      handle.dispatchEvent(event);
      return [onResize.mock.lastCall?.[0], event.defaultPrevented];
    });
    expect(moves).toStrictEqual([
      [START + STEP, true],
      [START - STEP, true],
      [MIN, true],
      [MAX, true],
    ]);
    const other = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "a" });
    handle.dispatchEvent(other);
    expect([onResize.mock.calls.length, other.defaultPrevented]).toStrictEqual([
      moves.length,
      false,
    ]);
    expect([
      handle.getAttribute("aria-valuenow"),
      handle.getAttribute("aria-valuetext"),
    ]).toStrictEqual([String(START), "50%"]);
    dispose();
  });
});

describe("resize handle for a height", () => {
  it("on a height handle, moves with the up and down arrows and says it lies across", () => {
    expect.hasAssertions();
    const onResize = vi.fn<(value: number) => void>();
    const { dispose, handle } = showHandle(onResize, "height");
    for (const key of ["ArrowDown", "ArrowUp", "ArrowRight"]) {
      handle.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key }));
    }
    expect(onResize.mock.calls.map(([value]) => value)).toStrictEqual([START + STEP, START - STEP]);
    expect(handle.getAttribute("aria-orientation")).toBe("horizontal");
    dispose();
  });
});
