import type { JSX } from "@solidjs/web";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { CardRoomContext, HomeHandles, useShownMapHeight } from "@/ui/home-handles.tsx";
import type { HomeModel } from "@/ui/home-model.ts";
import { HomePane } from "@/ui/home-pane.tsx";
import type { HomeSettings } from "@/ui/home-settings-data.ts";
import { useHomeState } from "@/ui/home-state.ts";
import { HomeTablePane } from "@/ui/home-table-pane.tsx";
import type { MapShapes } from "@/ui/map/draw-map.ts";
import type { SelectionStore } from "@/ui/selection-data.ts";

/** What the home page needs. */
interface HomePageProps {
  readonly atlas: DisplayedAtlas;
  readonly shapes: MapShapes;
  /** The page's lookups, built once by the site (the header's summary reads them too). */
  readonly model: () => HomeModel;
  /** What is open, kept in the URL by the caller, and how to change it. */
  readonly store: SelectionStore;
  /** The settings the site holds for the page: the view, the columns' labels and the sizes. */
  readonly settings: HomeSettings;
  /** How the globe fetches its outlines. */
  readonly load: typeof fetch;
}

/** The ids the resize handles name as what they resize. */
const TABLE_PANE_ID = "table-pane";
const TABLE_ID = "matrix";

/**
 * The home page: the table on the left and the flat map or the globe on the right, with a
 * handle between them that resizes the two. On phones (layout E, Xavier, 2026-12-06) the map
 * sits above the table with a bar between them that sets its height; the page itself does not
 * scroll, the title folds away while the table is scrolled down, and the footer ends the
 * table. Opening a city or a country from the table moves the map or globe and opens its card;
 * a minimised card reports itself to the page, which gives the map's extra room back.
 * @param props The data, the world's layers, what is open and the page's settings.
 * @returns The page.
 */
function HomePage(props: HomePageProps): JSX.Element {
  const home = useHomeState(
    () => props.atlas,
    () => props.model(),
    () => props.store,
  );
  const found: { main?: HTMLElement } = {};
  const map = useShownMapHeight(
    () => props.settings,
    () => home.cardKey(),
  );
  return (
    <main
      id="main"
      class="home"
      tabindex="-1"
      style={{
        "--map-h": `${String(map.height())}svh`,
        "--split": `${String(props.settings.split())}%`,
      }}
      ref={(main) => {
        found.main = main;
      }}
    >
      <HomeTablePane
        id={TABLE_PANE_ID}
        tableId={TABLE_ID}
        home={home}
        settings={props.settings}
        updatedOn={props.atlas.updatedOn}
      />
      <HomeHandles
        settings={props.settings}
        controls={TABLE_PANE_ID}
        width={() => found.main?.clientWidth ?? 0}
        mapRow={() => found.main?.querySelector(".map-pane")?.clientHeight ?? 0}
        mapHeight={map.height}
        onMapHeight={map.onHeight}
      />
      <CardRoomContext value={map.room}>
        <HomePane
          home={home}
          shapes={props.shapes}
          globe={props.settings.globe()}
          load={props.load}
        />
      </CardRoomContext>
    </main>
  );
}

export { HomePage };
