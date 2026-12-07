import { describe, expect, it, onTestFinished, vi } from "vitest";

import { swapView } from "@/ui/view-swap.ts";

/**
 * Stubs the visitor's motion setting and the browser's view transitions.
 * @param reduce Whether the visitor asked for reduced motion.
 * @returns The stubbed startViewTransition.
 */
function stubBrowser(
  reduce: boolean,
): ReturnType<typeof vi.fn<(update: () => void) => { finished: Promise<void> }>> {
  vi.stubGlobal(
    "matchMedia",
    vi.fn<() => { matches: boolean }>(() => ({ matches: reduce })),
  );
  const start = vi.fn<(update: () => void) => { finished: Promise<void> }>((update) => {
    update();
    return { finished: Promise.resolve() };
  });
  vi.stubGlobal("document", { startViewTransition: start });
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  return start;
}

describe("swapView", () => {
  it("runs the swap through a view transition when motion is allowed", () => {
    expect.hasAssertions();
    const start = stubBrowser(false);
    const change = vi.fn<() => void>();
    swapView(change);
    expect(start).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it("swaps at once, with no transition, under reduced motion", () => {
    expect.hasAssertions();
    const start = stubBrowser(true);
    const change = vi.fn<() => void>();
    swapView(change);
    expect(start).not.toHaveBeenCalled();
    expect(change).toHaveBeenCalledTimes(1);
  });

  it("swaps at once where the browser has no view transitions", () => {
    expect.hasAssertions();
    vi.stubGlobal(
      "matchMedia",
      vi.fn<() => { matches: boolean }>(() => ({ matches: false })),
    );
    vi.stubGlobal("document", {});
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const change = vi.fn<() => void>();
    swapView(change);
    expect(change).toHaveBeenCalledTimes(1);
  });
});
