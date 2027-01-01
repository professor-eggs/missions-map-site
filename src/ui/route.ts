import { displayedMissionType } from "@/domain/displayed-mission-types.ts";
import type { Route } from "@/ui/route-data.ts";
import type { Selection } from "@/ui/selection-data.ts";

/** The home page with nothing open, on the globe: the view it starts in (Xavier, 2027-01-01). */
const HOME_ROUTE: Route = { page: "home", selection: {} };
/** The About page. */
const ABOUT_ROUTE: Route = { page: "about" };
/** The corrections form, about nothing in particular. */
const CORRECTIONS_ROUTE: Route = { page: "corrections" };
/** The data's sources and licences. */
const CREDITS_ROUTE: Route = { page: "credits" };
/** Any URL the site has no page for. */
const NOT_FOUND: Route = { page: "not-found" };

/** The query value that asks the corrections form for a map location. */
const SUGGEST_MAP_LOCATION = "map-location";

/** Sections that moved from About to the sources page (2026-12-03), so old links still land. */
const MOVED_TO_CREDITS: ReadonlySet<string> = new Set(["licence", "sources"]);

/** About's corrections section, whose form moved to a page of its own (Xavier, 2026-12-04). */
const MOVED_TO_CORRECTIONS = "corrections";

/**
 * The route for an address with its section: About's old sources and licence sections now live
 * on the sources page, and its corrections section on the corrections page.
 * @param route The route read from the path and query.
 * @param hash The section, without its "#".
 * @returns The route.
 */
function withMovedSection(route: Route, hash: string): Route {
  if (route.page !== "about") {
    return route;
  }
  if (hash === MOVED_TO_CORRECTIONS) {
    return CORRECTIONS_ROUTE;
  }
  return MOVED_TO_CREDITS.has(hash) ? CREDITS_ROUTE : route;
}

/**
 * A home route, on the globe or the flat map.
 * @param selection What is open.
 * @param globe Whether the globe shows.
 * @returns The route.
 */
function homeRoute(selection: Selection, globe: boolean): Route {
  return globe ? { page: "home", selection } : { map: true, page: "home", selection };
}

/**
 * The path's segments, without empty ones from leading or trailing slashes.
 * @param path The URL path.
 * @returns The segments, decoded.
 */
function segmentsOf(path: string): readonly string[] {
  try {
    return path
      .split("/")
      .filter((segment) => segment !== "")
      .map((segment) => decodeURIComponent(segment));
  } catch {
    return ["\u0000"];
  }
}

/**
 * The home route for a city, keeping the country view it was opened from.
 * @param cityId The city's id.
 * @param from The `from` query value: a source id in lower case, or nothing.
 * @returns The route.
 */
function cityRoute(cityId: string, from: string | null): Route {
  return {
    page: "home",
    selection: from === null || from === "" ? { cityId } : { cityId, sourceId: from.toUpperCase() },
  };
}

/**
 * The address the globe page had before the globe moved into the map's place (#19):
 * `/globe?from=<source>` or `/globe?city=<city id>`. Links shared since then still open the
 * same view, now on the home page, where the globe is the view unless the address says otherwise.
 * @param search The URL query.
 * @returns The route.
 */
function oldGlobeRoute(search: string): Route {
  const query = new URLSearchParams(search);
  const city = query.get("city") ?? "";
  const from = query.get("from") ?? "";
  if (city !== "") {
    return cityRoute(city.toLowerCase(), from);
  }
  return { page: "home", selection: from === "" ? {} : { sourceId: from.toUpperCase() } };
}

/**
 * The corrections route, with a map-location suggestion when the query carries one
 * (`?suggest=map-location&source=<source>&city=<city id>&type=<mission type>`); a suggestion
 * missing any part, or naming a type the site does not show, is a general correction.
 * @param search The URL query.
 * @returns The route.
 */
function correctionsRoute(search: string): Route {
  const query = new URLSearchParams(search);
  const sourceId = (query.get("source") ?? "").toUpperCase();
  const cityId = (query.get("city") ?? "").toLowerCase();
  const missionType = displayedMissionType(query.get("type") ?? "");
  const whole = sourceId !== "" && cityId !== "" && missionType !== "";
  return query.get("suggest") === SUGGEST_MAP_LOCATION && whole
    ? { page: "corrections", suggest: { cityId, missionType, sourceId } }
    : CORRECTIONS_ROUTE;
}

/** How each first segment reads the rest of the URL: the second segment (if any) and the query. */
const PAGES: Readonly<Record<string, (second: string | undefined, search: string) => Route>> = {
  about: (second) => (typeof second === "string" ? NOT_FOUND : ABOUT_ROUTE),
  city: (second, search) =>
    typeof second === "string"
      ? cityRoute(second.toLowerCase(), new URLSearchParams(search).get("from"))
      : NOT_FOUND,
  corrections: (second, search) =>
    typeof second === "string" ? NOT_FOUND : correctionsRoute(search),
  credits: (second) => (typeof second === "string" ? NOT_FOUND : CREDITS_ROUTE),
  from: (second) =>
    typeof second === "string"
      ? { page: "home", selection: { sourceId: second.toUpperCase() } }
      : NOT_FOUND,
  globe: (second, search) => (typeof second === "string" ? NOT_FOUND : oldGlobeRoute(search)),
};

/**
 * A home route on the flat map when the query asks for it (`view=map`). Any other address shows
 * the globe, so links from when the globe was the one to ask for (`view=globe`) still open it.
 * @param route The route read from the path.
 * @param search The URL query.
 * @returns The route, with the view.
 */
function withView(route: Route, search: string): Route {
  return route.page === "home" && new URLSearchParams(search).get("view") === "map"
    ? { ...route, map: true }
    : route;
}

/**
 * Reads a URL: `/`, `/city/<city id>` (with `?from=<source>` when opened from a country view),
 * `/from/<source>`, `/about`, `/corrections` (with a map-location suggestion) and `/credits`;
 * home addresses add `view=map` when the flat map is in the globe's place, and the old `/globe` addresses still open their view. Anything else is not found. Ids are read in any case: city
 * ids are lower-case slugs and source ids upper case. They are checked against the data by the
 * caller.
 * @param path The URL path.
 * @param search The URL query, with or without its "?".
 * @returns The route.
 */
function parseRoute(path: string, search: string): Route {
  const [first, second, ...rest] = segmentsOf(path);
  if (typeof first !== "string") {
    return withView(HOME_ROUTE, search);
  }
  const page = PAGES[first];
  return Object.hasOwn(PAGES, first) && page && rest.length === 0
    ? withView(page(second, search), search)
    : NOT_FOUND;
}

/**
 * The URL of a home page selection and view.
 * @param selection What is open.
 * @param globe Whether the globe shows, rather than the flat map.
 * @returns The path, with a query when a city was opened from a country view or the flat map shows.
 */
function selectionPath(selection: Selection, globe: boolean): string {
  const { cityId, sourceId } = selection;
  const query = new URLSearchParams();
  let path = "/";
  if (typeof cityId === "string") {
    path = `/city/${encodeURIComponent(cityId)}`;
    if (typeof sourceId === "string") {
      query.set("from", sourceId.toLowerCase());
    }
  } else if (typeof sourceId === "string") {
    path = `/from/${encodeURIComponent(sourceId.toLowerCase())}`;
  }
  if (!globe) {
    query.set("view", "map");
  }
  const search = query.toString();
  return search === "" ? path : `${path}?${search}`;
}

/**
 * The URL of a route; the inverse of parseRoute for home, About, corrections and the sources page. Not found
 * has no URL of its own, so it maps to the home page.
 * @param route The route.
 * @returns The path, with its query if any.
 */
function routePath(route: Route): string {
  if (route.page === "home") {
    return selectionPath(route.selection, route.map !== true);
  }
  if (route.page === "corrections" && route.suggest) {
    const query = new URLSearchParams({
      city: route.suggest.cityId,
      source: route.suggest.sourceId.toLowerCase(),
      suggest: SUGGEST_MAP_LOCATION,
      type: route.suggest.missionType,
    });
    return `/corrections?${query.toString()}`;
  }
  return route.page === "not-found" ? "/" : `/${route.page}`;
}

export {
  ABOUT_ROUTE,
  CORRECTIONS_ROUTE,
  CREDITS_ROUTE,
  HOME_ROUTE,
  homeRoute,
  NOT_FOUND,
  parseRoute,
  routePath,
  withMovedSection,
};
