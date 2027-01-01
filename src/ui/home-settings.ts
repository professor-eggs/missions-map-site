import { createMemo, createSignal } from "solid-js";

import type { HomeSettings } from "@/ui/home-settings-data.ts";
import { MAP_HEIGHT_START } from "@/ui/map-height-handle.tsx";
import { CITY_START } from "@/ui/matrix-table.tsx";
import { useNavigation } from "@/ui/navigation.ts";
import type { Route } from "@/ui/route-data.ts";
import { ABOUT_ROUTE, homeRoute } from "@/ui/route.ts";
import type { Selection } from "@/ui/selection-data.ts";
import { titleFold } from "@/ui/title-fold.ts";
import { swapView } from "@/ui/view-swap.ts";

/** The table's share of the width to start, in percent: half. */
const SPLIT_START = 50;
/**
 * The map/globe switch's handler. On home the views swap with the iris, and the target is read
 * when the swap runs (a frame after the press), so quick presses stack up, and a press of
 * About in that frame is not undone. From another page the pane simply appears.
 * @param route The route showing.
 * @param globe Whether the globe shows.
 * @returns The handler.
 */
function useGlobeSwitch(route: () => Route, globe: () => boolean): () => void {
  const navigation = useNavigation();
  function switchView(): void {
    const now = route();
    navigation.go(homeRoute(now.page === "home" ? now.selection : {}, !globe()));
  }
  function switchOnHome(): void {
    if (route().page === "home") {
      switchView();
    }
  }
  return (): void => {
    if (route().page === "home") {
      swapView(switchOnHome);
    } else {
      switchView();
    }
  };
}

/**
 * The title's fold on phones: whether it is folded, and the title block's height, which the
 * header measures as it changes and the fold slides the page by.
 * @returns The fold, what the table calls as it scrolls, the height and its setter.
 */
function useTitleFold(): Pick<
  HomeSettings,
  "onTableScroll" | "titleFolded" | "titleRow" | "setTitleRow"
> {
  const [titleFolded, setTitleFolded] = createSignal(false);
  const [titleRow, setTitleRow] = createSignal(0);
  return {
    onTableScroll: (scroll): void => {
      setTitleFolded((folded) => titleFold(folded, scroll));
    },
    setTitleRow: (height): void => {
      setTitleRow(height);
    },
    titleFolded,
    titleRow,
  };
}

/**
 * The home page's settings. The view lives in the address (`view=map` for the flat map, the
 * globe otherwise), so it can be shared and the Back button undoes a switch; while the visitor reads About it is remembered, with
 * what was open, so the way back returns to the same view. The others last for the visit.
 * @param route The route showing.
 * @returns The settings.
 */
function useHomeSettings(route: () => Route): HomeSettings {
  const navigation = useNavigation();
  const globe = createMemo<boolean>((shown) => {
    const now = route();
    return now.page === "home" ? now.map !== true : shown !== false;
  });
  const left = createMemo<Selection>((open) => {
    const now = route();
    return now.page === "home" ? now.selection : (open ?? {});
  });
  const [showNames, setShowNames] = createSignal(false);
  const [split, setSplit] = createSignal<number>(SPLIT_START);
  const [cityWidth, setCityWidth] = createSignal<number>(CITY_START);
  const [mapHeight, setMapHeight] = createSignal<number>(MAP_HEIGHT_START);
  const { onTableScroll, setTitleRow, titleFolded, titleRow } = useTitleFold();
  return {
    cityWidth,
    globe,
    mapHeight,
    onTableScroll,
    open: (selection): void => {
      navigation.go(homeRoute(selection, globe()));
    },
    setCityWidth: (width): void => {
      setCityWidth(width);
    },
    setMapHeight: (height): void => {
      setMapHeight(height);
    },
    setSplit: (share): void => {
      setSplit(share);
    },
    setTitleRow,
    showNames,
    split,
    titleFolded,
    titleRow,
    toggleAbout: (): void => {
      navigation.go(route().page === "about" ? homeRoute(left(), globe()) : ABOUT_ROUTE);
    },
    toggleGlobe: useGlobeSwitch(route, globe),
    toggleNames: (): void => {
      setShowNames((names) => !names);
    },
  };
}

export { SPLIT_START, useHomeSettings };
