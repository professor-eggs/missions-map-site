import type { JSX } from "@solidjs/web";
import { createEffect, onSettled } from "solid-js";

import { CitySearch } from "@/ui/city-search.tsx";
import { HomeSwitches } from "@/ui/home-switches.tsx";
import { useNavigation } from "@/ui/navigation.ts";
import { homeRoute } from "@/ui/route.ts";

/** What the app's tools show and report. */
interface AppToolsProps {
  /** Whether the home page is showing; elsewhere the tools fold away behind the About switch. */
  readonly home: boolean;
  readonly showNames: boolean;
  readonly onNames: () => void;
  readonly globe: boolean;
  readonly onGlobe: () => void;
}

/**
 * Keeps the row at the width it had while the tools fold away and slide back, so on phones the
 * search slides whole instead of squashing into the moving line. Once the tools are back out on
 * home (when their slide ends, or at once without one), the row fills the line again.
 * @param home Whether the home page is showing, as a getter.
 * @param row The row, once it is on the page, as a getter.
 */
function usePinnedRow(home: () => boolean, row: () => HTMLElement | undefined): void {
  function release(): void {
    if (home()) {
      row()?.style.removeProperty("--tools-row-w");
    }
  }
  function slideBack(): void {
    // Test DOMs may lack the Web Animations API; with no slides the row is freed at once.
    const tools = row()?.parentElement;
    const slides = tools && "getAnimations" in tools ? tools.getAnimations() : [];
    if (slides.length === 0) {
      release();
    }
    for (const slide of slides) {
      slide.addEventListener("finish", release, { once: true });
    }
  }
  // While home shows, the row's width is noted: once the fold starts, the line is changing.
  // Test DOMs may lack ResizeObserver; there the row folds at whatever width it has.
  const seen = { width: 0 };
  onSettled((): (() => void) => {
    const now = row();
    const watches =
      now && "ResizeObserver" in globalThis
        ? [
            new ResizeObserver(() => {
              if (home()) {
                seen.width = now.offsetWidth;
              }
            }),
          ]
        : [];
    for (const watch of watches) {
      watch.observe(now ?? document.body);
    }
    return () => {
      for (const watch of watches) {
        watch.disconnect();
      }
    };
  });
  createEffect(home, (showing) => {
    if (showing) {
      slideBack();
    } else if (seen.width > 0) {
      row()?.style.setProperty("--tools-row-w", `${String(seen.width)}px`);
    }
  });
}

/**
 * The app's tools in the header: the city search and the home page's switches. Away from home
 * they slide behind the page switch and fold away; they slide back out on home.
 * @param props Whether home shows, and the home page's switches.
 * @returns The tools.
 */
function AppTools(props: AppToolsProps): JSX.Element {
  const navigation = useNavigation();
  const found: { row?: HTMLElement } = {};
  usePinnedRow(
    () => props.home,
    () => found.row,
  );
  return (
    <div class={{ "app-tools": true, folded: !props.home }} inert={!props.home}>
      <div
        class="app-tools-row"
        ref={(row) => {
          found.row = row;
        }}
      >
        <CitySearch
          id="city-search"
          onPick={(cityId) => {
            navigation.go(homeRoute({ cityId }, props.globe));
          }}
        />
        <HomeSwitches
          showNames={props.showNames}
          onNames={props.onNames}
          globe={props.globe}
          onGlobe={props.onGlobe}
        />
      </div>
    </div>
  );
}

export { AppTools };
