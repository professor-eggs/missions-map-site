import { createEffect, createMemo, createSignal, untrack } from "solid-js";

import type { GlobeScene } from "@/domain/globe-scene-data.ts";

import { LAUNCH_MS } from "./globe-launch.ts";
import type { GlobeMarks } from "./globe-marks-data.ts";
import { globeMarks } from "./globe-marks.ts";
import { TURN_MS } from "./globe-motion.ts";

/** Past the slowest turn and launch, a card stops waiting, for a globe whose frames are paused
    (a hidden tab) or stopped, in ms. */
const SPARE_MS = 400;
const LONGEST_WAIT = TURN_MS + LAUNCH_MS + SPARE_MS;

/** The globe's marks, and whether their lines are still on their way. */
interface GlobeLanding {
  readonly marks: () => GlobeMarks;
  /** True from a new choice until its lines have all landed. */
  readonly drawing: () => boolean;
  /** What the globe calls each time it shows every line landed. */
  readonly onLanded: (marks: GlobeMarks) => void;
}

/**
 * The globe's marks for a scene, and whether their lines are still drawing, so a newly opened
 * card can stay out of sight and not cover them as they draw (Xavier, 2026-12-04). Until the
 * globe first lands (still loading, or failed to load), nothing waits, and no wait outlasts
 * the slowest launch.
 * @param scene The scene, as a getter.
 * @returns The marks, whether they are drawing, and the globe's callback.
 */
function useGlobeLanding(scene: () => GlobeScene): GlobeLanding {
  const marks = createMemo(() => globeMarks(scene()));
  /* What the globe last landed (only the globe sets it, so nothing waits before it first
     lands), and the choice whose wait ran out. */
  const [landed, setLanded] = createSignal<GlobeMarks | false>(false);
  const [released, setReleased] = createSignal<GlobeMarks | false>(false);
  const drawing = createMemo(() => {
    const last = landed();
    const current = marks();
    return last !== false && last !== current && released() !== current;
  });
  createEffect(
    () => marks(),
    (current) => {
      const timer = setTimeout(() => {
        setReleased(() => current);
      }, LONGEST_WAIT);
      return (): void => {
        clearTimeout(timer);
      };
    },
  );
  return {
    drawing,
    marks,
    onLanded: (done): void => {
      // The canvas starts empty and lands that first; only the current choice's landing counts.
      if (done === untrack(marks)) {
        setLanded(() => done);
      }
    },
  };
}

export { useGlobeLanding };
