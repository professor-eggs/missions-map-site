import { createEffect, createMemo } from "solid-js";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import type { Messages } from "@/ui/i18n/messages.ts";
import { createNavigation } from "@/ui/navigation.ts";
import type { Route } from "@/ui/route-data.ts";
import { NOT_FOUND } from "@/ui/route.ts";
import type { Selection } from "@/ui/selection-data.ts";

/** The heading each page other than home puts before the site's name in the document title. */
const PAGE_TITLES: Readonly<
  Record<"about" | "corrections" | "credits" | "not-found", (messages: Messages) => string>
> = {
  about: (messages) => messages.aboutTitle,
  corrections: (messages) => messages.correctionsTitle,
  credits: (messages) => messages.creditsTitle,
  "not-found": (messages) => messages.notFoundTitle,
};

/**
 * Whether a city opened from a country view may keep it: only where that country has a
 * diplomatic mission, as on the page itself. A link can name any pair.
 * @param selection What the route opens.
 * @param atlas The public data set.
 * @returns True when the pair is shown on the page, or the route names only one of them.
 */
function pairKnown(selection: Selection, atlas: DisplayedAtlas): boolean {
  const { cityId, sourceId } = selection;
  return (
    typeof cityId !== "string" ||
    typeof sourceId !== "string" ||
    atlas.missions.some((mission) => mission.cityId === cityId && mission.sourceId === sourceId)
  );
}

/**
 * The route, or not found when it names a city or a CARICOM country (or the OECS) the data
 * does not have, or a city opened from a country with no diplomatic mission there, so a
 * mistyped or out-of-date link never opens an empty or misleading view.
 * @param route The route read from the URL.
 * @param atlas The public data set.
 * @returns The route, or not found.
 */
function knownRoute(route: Route, atlas: DisplayedAtlas): Route {
  if (route.page !== "home") {
    return route;
  }
  const { cityId, sourceId } = route.selection;
  const cityKnown = typeof cityId !== "string" || atlas.cities.some((city) => city.id === cityId);
  const sourceKnown =
    typeof sourceId !== "string" || atlas.sources.some((source) => source.id === sourceId);
  return cityKnown && sourceKnown && pairKnown(route.selection, atlas) ? route : NOT_FOUND;
}

/**
 * The site's navigation, and the route it is on with unknown cities and countries turned into
 * not found. Keeps the document title in step with the page.
 * @param atlas The public data set, as a getter.
 * @returns The navigation, and the checked route as a getter.
 */
function useSiteRoute(atlas: () => DisplayedAtlas): {
  readonly navigation: ReturnType<typeof createNavigation>;
  readonly route: () => Route;
} {
  const messages = useMessages();
  const navigation = createNavigation((next) => knownRoute(next, atlas()).page);
  const route = createMemo(() => knownRoute(navigation.route(), atlas()));
  createEffect(
    () => route().page,
    (page) => {
      document.title =
        page === "home"
          ? messages.siteTitle
          : `${PAGE_TITLES[page](messages)} · ${messages.siteTitle}`;
    },
  );
  return { navigation, route };
}

export { knownRoute, useSiteRoute };
