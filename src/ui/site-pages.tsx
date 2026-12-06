import type { JSX } from "@solidjs/web";
import { Match, Switch } from "solid-js";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import type { HomeModel } from "@/ui/home-model.ts";
import { HomePage } from "@/ui/home-page.tsx";
import type { HomeSettings } from "@/ui/home-settings-data.ts";
import type { MapShapes } from "@/ui/map/draw-map.ts";
import { OtherPages } from "@/ui/other-pages.tsx";
import type { Route } from "@/ui/route-data.ts";

/** What the pages need: the data, the map's layers, the checked route and a fetch function. */
interface SitePagesProps {
  readonly atlas: DisplayedAtlas;
  readonly shapes: MapShapes;
  readonly route: Route;
  /** How the globe fetches its outlines (the browser's fetch, or a stand-in in tests). */
  readonly load: typeof fetch;
  /** The home page's lookups, built once by the site, and its settings. */
  readonly model: () => HomeModel;
  readonly settings: HomeSettings;
}

/**
 * The page the URL names: home with its selection, or one of the other pages. Moving between
 * home selections keeps the home page mounted, so the map moves instead of reloading.
 * @param props The data and the route.
 * @returns The page.
 */
function SitePages(props: SitePagesProps): JSX.Element {
  return (
    <Switch fallback={<OtherPages atlas={props.atlas} route={props.route} />}>
      <Match when={props.route.page === "home"}>
        <HomePage
          atlas={props.atlas}
          shapes={props.shapes}
          model={props.model}
          settings={props.settings}
          load={props.load}
          store={{
            selection: () => (props.route.page === "home" ? props.route.selection : {}),
            setSelection: props.settings.open,
          }}
        />
      </Match>
    </Switch>
  );
}

export { SitePages };
