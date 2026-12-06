import type { JSX } from "@solidjs/web";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { AtlasContext } from "@/ui/atlas-context.ts";
import type { MapShapes } from "@/ui/map/draw-map.ts";
import { NavigationContext } from "@/ui/navigation.ts";
import { SiteFooter } from "@/ui/site-footer.tsx";
import { SiteFrame } from "@/ui/site-frame.tsx";
import { useSiteRoute } from "@/ui/site-route.ts";

/**
 * The site: the header and the page the URL names, and the footer under every page (on phones
 * the home page shows its own copy at the end of the table and the style sheet hides this
 * one), with the navigation and the data within reach of every part (the header's city search uses both).
 * @param props The data, the world's layers (the map waits for them on its own) and the fetch
 * function the globe loads its outlines with.
 * @returns The site.
 */
function Site(
  props: Readonly<{ atlas: DisplayedAtlas; shapes: MapShapes; load: typeof fetch }>,
): JSX.Element {
  const { navigation, route } = useSiteRoute(() => props.atlas);
  return (
    <NavigationContext value={navigation}>
      <AtlasContext value={() => props.atlas}>
        <SiteFrame atlas={props.atlas} shapes={props.shapes} route={route()} load={props.load} />
        <SiteFooter updatedOn={props.atlas.updatedOn} />
      </AtlasContext>
    </NavigationContext>
  );
}

export { Site };
