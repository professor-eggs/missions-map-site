import { createContext, createSignal, onSettled, useContext } from "solid-js";

import type { Route } from "@/ui/route-data.ts";
import { parseRoute, routePath, withMovedSection } from "@/ui/route.ts";

/** The page the visitor is on, and how to move to another. */
interface Navigation {
  readonly route: () => Route;
  /**
   * Moves to a route, adding a history entry so the Back button returns. A new page starts at
   * its top, or at the section the hash names.
   */
  readonly go: (route: Route, hash?: string) => void;
}

/** The site's navigation. It has no default, so a component outside the provider fails loudly. */
const NavigationContext = createContext<Navigation>();

/**
 * The route in the browser's address bar now; an old link to a section that moved off About
 * opens the page it moved to.
 * @returns The route.
 */
function currentRoute(): Route {
  const { hash, pathname, search } = globalThis.location;
  return withMovedSection(parseRoute(pathname, search), hash.slice(1));
}

/**
 * Moves focus to the page's main content, unless the page already put it somewhere inside (a
 * city card's heading), which is the more exact place.
 */
function focusMain(): void {
  const main = document.querySelector<HTMLElement>("#main");
  if (main && !main.contains(document.activeElement)) {
    main.focus({ preventScroll: true });
  }
}

/**
 * After a move, once the new page is drawn: a named section scrolls into view and takes focus;
 * otherwise a new page starts at its top with focus on its main content, so keyboard and
 * screen reader users land on what changed.
 * @param newPage Whether the move changed page.
 * @param hash The section the move names, or "" for none.
 */
function settle(newPage: boolean, hash = ""): void {
  globalThis.requestAnimationFrame(() => {
    /* ":not(*)" matches nothing: no hash, no section. */
    const section = document.querySelector<HTMLElement>(
      hash === "" ? ":not(*)" : `#${CSS.escape(hash)}`,
    );
    if (section) {
      section.scrollIntoView();
      section.focus({ preventScroll: true });
    } else if (newPage) {
      globalThis.scrollTo(0, 0);
      focusMain();
    }
  });
}

/** How a route is shown: its page once checked against the data (an unknown city is not found). */
type PageOf = (route: Route) => Route["page"];

/**
 * The address of a route with its section, as the address bar would show it.
 * @param route The route.
 * @param hash The section, or "" for none.
 * @returns The path, query and hash.
 */
function addressOf(route: Route, hash: string): string {
  return hash === "" ? routePath(route) : `${routePath(route)}#${hash}`;
}

/**
 * The address bar now.
 * @returns The path, query and hash.
 */
function currentAddress(): string {
  const { hash, pathname, search } = globalThis.location;
  return `${pathname}${search}${hash}`;
}

/**
 * Navigation over the browser's history: the route follows the address bar, including Back
 * and Forward, and moving to a route pushes a history entry. Back and Forward settle focus and
 * scroll as a move does, and leaving a section for its page's top counts as a new place. On
 * first load the address is rewritten to its canonical form (so moving to the same view adds
 * no history entry), and since the page is drawn after the data arrives, too late for the
 * browser's own jump to a hash, a named section is brought into view here.
 * @param pageOf How a route is shown, so a move between home and not found counts as new.
 * @returns The navigation.
 */
function createNavigation(pageOf: PageOf): Navigation {
  const [route, setRoute] = createSignal(currentRoute());
  let shownHash = globalThis.location.hash.slice(1);
  function move(next: Route, hash: string): void {
    const newPage = pageOf(next) !== pageOf(route());
    const leftSection = shownHash !== "" && hash === "";
    shownHash = hash;
    setRoute(next);
    settle(newPage || leftSection, hash);
  }
  function follow(): void {
    move(currentRoute(), globalThis.location.hash.slice(1));
  }
  onSettled(() => {
    /* The site places scroll itself after every move; the browser's own restore would land
       later and undo it. */
    globalThis.history.scrollRestoration = "manual";
    const canonical = addressOf(route(), shownHash);
    if (pageOf(route()) !== "not-found" && canonical !== currentAddress()) {
      globalThis.history.replaceState({}, "", canonical);
    }
    settle(false, shownHash);
    globalThis.addEventListener("popstate", follow);
    return (): void => {
      globalThis.removeEventListener("popstate", follow);
    };
  });
  return {
    go: (next: Route, hash = ""): void => {
      const address = addressOf(next, hash);
      if (address !== currentAddress()) {
        globalThis.history.pushState({}, "", address);
      }
      move(next, hash);
    },
    route,
  };
}

/**
 * The site's navigation, for components that link or read the page.
 * @returns The navigation.
 */
function useNavigation(): Navigation {
  return useContext(NavigationContext);
}

export { createNavigation, NavigationContext, useNavigation };
