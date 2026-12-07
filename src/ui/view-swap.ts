import { flush } from "solid-js";

import { prefersReducedMotion } from "@/ui/reduced-motion.ts";

/**
 * Swaps the map and the globe with an iris: the new view opens as a circle from the pane's
 * top right, near the switch that asked for it (option C, Xavier, 2026-12-03; see
 * docs/design/README.md). The browser's view transitions draw it from snapshots of the pane
 * (`view-transition-name: view-pane` in styles.css), so neither view has to stay mounted.
 * This is the site's only view transition, so styles.css turns the page-wide cross-fade off
 * outright. A failure inside the swap rejects the transition's promises, which the browser
 * reports as an unhandled rejection, as it would any other failure.
 * Where the browser has no view transitions, or the visitor asked for reduced motion, the views
 * swap at once. Back and Forward also swap at once: the iris marks the switch being pressed.
 * @param change What swaps the views (the switch's own handler).
 */
function swapView(change: () => void): void {
  if (prefersReducedMotion() || !("startViewTransition" in document)) {
    change();
    return;
  }
  document.startViewTransition(() => {
    change();
    /* The snapshot of the new view is taken once this returns, so the swap lands now. */
    flush();
  });
}

export { swapView };
