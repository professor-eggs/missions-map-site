import { render } from "@solidjs/web";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { EN } from "@/ui/i18n/en.ts";
import { MessagesContext } from "@/ui/i18n/messages-context.ts";

import { createGlobeView } from "./globe-motion.ts";
import { GlobeSurface } from "./globe-surface.tsx";

const PRESS_AT = 100;
const DRAG_BY = 60;

/**
 * Fires a pointer event on the globe.
 * @param canvas The globe's canvas, as a getter.
 * @param type The event.
 * @param across Where the pointer is, in pixels from the left.
 */
function pointer(canvas: () => Element, type: string, across: number): void {
  const event = new MouseEvent(type, { bubbles: true, clientX: across, clientY: PRESS_AT });
  Object.defineProperty(event, "pointerId", { value: 1 });
  canvas().dispatchEvent(event);
}

/**
 * The globe's canvas in a rendered host, or the host if none was drawn.
 * @param host The host, as a getter.
 * @returns The canvas.
 */
function canvasIn(host: () => HTMLElement): Element {
  return host().querySelector("canvas") ?? host();
}

describe("globe surface", () => {
  it("turns the globe when a press is dragged", () => {
    expect.hasAssertions();
    Object.defineProperty(Element.prototype, "setPointerCapture", {
      configurable: true,
      value: vi.fn<() => void>(),
    });
    const view = createGlobeView();
    const host = document.createElement("div");
    const dispose = render(
      () => (
        <MessagesContext value={EN}>
          <GlobeSurface view={view} />
        </MessagesContext>
      ),
      host,
    );
    onTestFinished(() => {
      dispose();
      Reflect.deleteProperty(Element.prototype, "setPointerCapture");
    });
    const canvas = canvasIn(() => host);
    expect(canvas).toBeInstanceOf(HTMLCanvasElement);
    const [before] = view().projection.rotate();
    pointer(() => canvas, "pointerdown", PRESS_AT);
    pointer(() => canvas, "pointermove", PRESS_AT + DRAG_BY);
    expect(view().projection.rotate()[0]).not.toBe(before);
  });
});
