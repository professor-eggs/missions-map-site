import type { JSX } from "@solidjs/web";
import { onSettled } from "solid-js";

import type { HomeSettings } from "@/ui/home-settings-data.ts";
import type { useHomeState } from "@/ui/home-state.ts";
import { MatrixTable } from "@/ui/matrix-table.tsx";
import { SiteFooter } from "@/ui/site-footer.tsx";

/** What the table's pane shows and reports. */
interface HomeTablePaneProps {
  readonly id: string;
  readonly tableId: string;
  readonly home: ReturnType<typeof useHomeState>;
  readonly settings: HomeSettings;
  /** The data's last update, as an ISO date, for the footer that ends the table on phones. */
  readonly updatedOn: string;
}

/**
 * The table's pane. It reports how far it has scrolled, so the title can fold away on phones,
 * and on phones it ends with the footer, since there the page itself does not scroll to it. The
 * site's own footer stays under the page for wider screens; the style sheet shows one of the two.
 * @param props The pane's id, the home page's state and settings, and the data's date.
 * @returns The pane.
 */
function HomeTablePane(props: HomeTablePaneProps): JSX.Element {
  // A fresh table starts at its top, so the title shows again on the way back to home.
  onSettled(() => {
    props.settings.onTableScroll({ room: 0, title: 0, titleRow: 0, top: 0 });
  });
  return (
    <div
      class="table-pane"
      id={props.id}
      onScroll={(event) => {
        const pane = event.currentTarget;
        const header = pane.closest(".tool")?.querySelector(".site-header");
        props.settings.onTableScroll({
          room: pane.scrollHeight - pane.clientHeight,
          // The whole header, a little more than the fold gives back, which only errs safe.
          title: header?.clientHeight ?? 0,
          titleRow: header?.firstElementChild?.clientHeight ?? 0,
          top: pane.scrollTop,
        });
      }}
    >
      <MatrixTable
        id={props.tableId}
        matrix={props.home.model().matrix}
        organizations={props.home.model().organizations}
        selection={props.home.selection()}
        showNames={props.settings.showNames()}
        cityWidth={props.settings.cityWidth()}
        onCityWidth={props.settings.setCityWidth}
        onCity={(cityId) => {
          props.home.openCity(cityId, false);
        }}
        onCountry={props.home.openCountry}
      />
      <SiteFooter updatedOn={props.updatedOn} />
    </div>
  );
}

export { HomeTablePane };
