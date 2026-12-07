import type { JSX } from "@solidjs/web";
import { Match, Switch } from "solid-js";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { CorrectionsPage } from "@/ui/corrections-page.tsx";
import { NotFoundPage } from "@/ui/not-found-page.tsx";
import { AboutPage, CreditsPage } from "@/ui/reading-page.tsx";
import type { Route } from "@/ui/route-data.ts";

/**
 * The pages other than home: About, the corrections page, the sources and licences, and not
 * found.
 * @param props The data and the route.
 * @returns The page.
 */
function OtherPages(props: Readonly<{ atlas: DisplayedAtlas; route: Route }>): JSX.Element {
  return (
    <Switch>
      <Match when={props.route.page === "about"}>
        <AboutPage updatedOn={props.atlas.updatedOn} />
      </Match>
      <Match when={props.route.page === "corrections"}>
        <CorrectionsPage atlas={props.atlas} route={props.route} />
      </Match>
      <Match when={props.route.page === "credits"}>
        <CreditsPage updatedOn={props.atlas.updatedOn} />
      </Match>
      <Match when={props.route.page === "not-found"}>
        <NotFoundPage />
      </Match>
    </Switch>
  );
}

export { OtherPages };
