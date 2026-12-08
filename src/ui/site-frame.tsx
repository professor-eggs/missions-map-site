import type { JSX } from "@solidjs/web";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { useFrameModel } from "@/ui/frame-model.ts";
import { useHomeSettings } from "@/ui/home-settings.ts";
import type { MapShapes } from "@/ui/map/draw-map.ts";
import type { Route } from "@/ui/route-data.ts";
import { SiteHeader } from "@/ui/site-header.tsx";
import { SitePages } from "@/ui/site-pages.tsx";

/**
 * The header and the page under it. The header is drawn once, here, so it never moves or
 * redraws between pages. The home page's settings (its switches and sizes) live here too, so
 * they hold while the visitor reads About and comes back.
 * @param props The data, the world's layers, the checked route and the globe's fetch function.
 * @returns The header and the page.
 */
function SiteFrame(
  props: Readonly<{ atlas: DisplayedAtlas; shapes: MapShapes; route: Route; load: typeof fetch }>,
): JSX.Element {
  const { model, summary } = useFrameModel(() => props.atlas);
  const settings = useHomeSettings(() => props.route);
  return (
    <div
      class={{
        frame: true,
        "title-folded": settings.titleFolded(),
        tool: props.route.page === "home",
      }}
      style={{ "--title-h": `${String(settings.titleRow())}px` }}
    >
      <SiteHeader
        summary={summary()}
        showNames={settings.showNames()}
        onNames={settings.toggleNames}
        globe={settings.globe()}
        onGlobe={settings.toggleGlobe}
        home={props.route.page === "home"}
        about={props.route.page === "about"}
        onPage={settings.toggleAbout}
        onTitleHeight={settings.setTitleRow}
      />
      <SitePages
        atlas={props.atlas}
        shapes={props.shapes}
        route={props.route}
        load={props.load}
        model={model}
        settings={settings}
      />
    </div>
  );
}

export { SiteFrame };
