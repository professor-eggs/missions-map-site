import type { JSX } from "@solidjs/web";
import { For, onSettled } from "solid-js";

import type { Matrix } from "@/domain/build-matrix.ts";
import { placeLabel } from "@/domain/place-label.ts";
import { ColumnHead } from "@/ui/column-head.tsx";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import { ResizeHandle } from "@/ui/resize-handle.tsx";
import type { Selection } from "@/ui/selection-data.ts";
import { watchStickyEdges } from "@/ui/sticky-edges.ts";
import { watchTipEscape } from "@/ui/tip-escape.ts";

/** What the table shows and reports. */
interface MatrixTableProps {
  readonly matrix: Matrix;
  readonly selection: Selection;
  /** Column headers show country names instead of flags. */
  readonly showNames: boolean;
  readonly onCity: (cityId: string) => void;
  readonly onCountry: (sourceId: string) => void;
  /** The City column's width in pixels, which its handle changes. */
  readonly cityWidth: number;
  readonly onCityWidth: (width: number) => void;
  /** The table's id, which the City column's handle names as what it resizes. */
  readonly id: string;
  /** The organisations among the sources, named as in the header's summary line, for the
      totals' hover hints. */
  readonly organizations: readonly string[];
}

/** The City column's width to start, its limits and click presets, in pixels; city names wrap to
    fit. Narrow, so the width goes to the flags and marks; the region rows span the whole table
    and never widen it (Xavier, 2026-12-05). */
const CITY_START = 120;
/** A click on the handle steps through these widths. */
const CITY_NARROW = 100;
const CITY_WIDE = 200;
const CITY_WIDTH = {
  max: 420,
  min: 96,
  presets: [CITY_NARROW, CITY_START, CITY_WIDE],
  step: 16,
} as const;

/** The columns besides the countries': City at the start and Total at the end. */
const OTHER_COLUMNS = 2;

/**
 * One city's row: its name and country, a mark under each CARICOM country with a diplomatic
 * mission there, and its total.
 * @param props The row and the table's props.
 * @returns The row.
 */
function CityRow(
  props: Readonly<{ row: Matrix["groups"][number]["rows"][number]; table: MatrixTableProps }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <tr class={{ active: props.table.selection.cityId === props.row.city.id }}>
      <th scope="row">
        <button
          type="button"
          class="city"
          aria-pressed={props.table.selection.cityId === props.row.city.id ? "true" : "false"}
          onClick={() => {
            props.table.onCity(props.row.city.id);
          }}
        >
          <b>{props.row.city.name}</b>
          <span>{placeLabel(props.row.city)}</span>
        </button>
      </th>
      <For each={props.table.matrix.sources}>
        {(source) =>
          /* Plain markup: a cell never changes, and the open column is marked once on
             its <col>, so a click does not touch every cell. */
          props.row.sourceIds.has(source.id) ? (
            <td>
              <span class="yes" role="img" aria-label={messages.hasMission(source.name)} />
            </td>
          ) : (
            <td />
          )
        }
      </For>
      <td class="total">{props.row.sourceIds.size}</td>
    </tr>
  );
}

/**
 * One region: its heading row, then one row per city with a mark under each CARICOM country
 * that has a diplomatic mission there.
 * @param props The region's group and the table's props.
 * @returns The row group.
 */
function RegionRows(
  props: Readonly<{ group: Matrix["groups"][number]; table: MatrixTableProps }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <tbody>
      <tr class="region">
        <th colspan={props.table.matrix.sources.length + OTHER_COLUMNS} scope="rowgroup">
          <span class="region-label">
            <span class="region-name">{props.group.region.name}</span>
            <span class="region-count">
              <span aria-hidden="true">{props.group.rows.length}</span>
              <span class="visually-hidden">{messages.regionCities(props.group.rows.length)}</span>
            </span>
          </span>
        </th>
      </tr>
      <For each={props.group.rows}>{(row) => <CityRow row={row} table={props.table} />}</For>
    </tbody>
  );
}

/**
 * The pinned bottom row: each country's count of cities, and the grand total in the corner.
 * @param props The matrix, and the organisations among its sources.
 * @returns The table's foot.
 */
function TotalsRow(
  props: Readonly<{ matrix: Matrix; organizations: readonly string[] }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <tfoot>
      <tr>
        <th scope="row" title={messages.totalRowHint(props.organizations)}>
          {messages.totalRow}
          <span class="visually-hidden"> {messages.totalRowCounts}</span>
        </th>
        <For each={props.matrix.sources}>
          {(source) => <td>{props.matrix.totals.get(source.id) ?? 0}</td>}
        </For>
        <td class="total" title={messages.allMarks(props.matrix.total)}>
          <span aria-hidden="true">{props.matrix.total}</span>
          <span class="visually-hidden">{messages.allMarks(props.matrix.total)}</span>
        </td>
      </tr>
    </tfoot>
  );
}

/**
 * The City column's header, with the handle that sets the column's width.
 * @param props The width in pixels, what a resize does, and the table's id.
 * @returns The header cell.
 */
function CityHead(
  props: Readonly<{ width: number; onWidth: (width: number) => void; table: string }>,
): JSX.Element {
  const messages = useMessages();
  /* Named outright: the handle's own label would otherwise join the header's name. */
  return (
    <th class="corner" scope="col" aria-label={messages.cityColumn}>
      {messages.cityColumn}
      <ResizeHandle
        label={messages.cityWidthLabel}
        along="width"
        kind="city-handle"
        controls={props.table}
        value={props.width}
        {...CITY_WIDTH}
        pixelsPerUnit={() => 1}
        valueText={messages.pixels(Math.round(props.width))}
        onResize={props.onWidth}
      />
    </th>
  );
}

/**
 * The matrix: cities grouped by region (A to Z within each), one column per CARICOM country
 * then the OECS, and the totals: each city's count of sources in a Total column pinned to the
 * right edge, and each country's count of cities in a row pinned to the bottom (option C,
 * Xavier, 2026-12-04), so both stay in view however the table scrolls. It is also the map's accessible
 * alternative: every city and country the map shows can be opened from here by keyboard.
 * @param props The matrix, the selection, the column style and the click handlers.
 * @returns The table.
 */
function MatrixTable(props: MatrixTableProps): JSX.Element {
  const messages = useMessages();
  const found: { table?: HTMLTableElement } = {};
  onSettled(() => watchStickyEdges(() => found.table));
  onSettled(() => watchTipEscape(() => found.table, ".col-head"));
  return (
    <table
      id={props.id}
      class="matrix"
      style={{ "--city-col": `${String(props.cityWidth)}px` }}
      ref={(table) => {
        found.table = table;
      }}
    >
      <caption class="visually-hidden">{messages.tableCaption}</caption>
      <colgroup>
        <col />
        <For each={props.matrix.sources}>
          {(source) => <col class={{ "col-on": props.selection.sourceId === source.id }} />}
        </For>
      </colgroup>
      <thead>
        <tr>
          <CityHead width={props.cityWidth} onWidth={props.onCityWidth} table={props.id} />
          <For each={props.matrix.sources}>
            {(source) => (
              <ColumnHead
                source={source}
                showNames={props.showNames}
                selected={props.selection.sourceId === source.id}
                onCountry={props.onCountry}
              />
            )}
          </For>
          <th class="total" scope="col" title={messages.totalColumnHint(props.organizations)}>
            <span class="visually-hidden">{messages.totalColumn}</span>
          </th>
        </tr>
      </thead>
      <For each={props.matrix.groups}>{(group) => <RegionRows group={group} table={props} />}</For>
      <TotalsRow matrix={props.matrix} organizations={props.organizations} />
    </table>
  );
}

export { CITY_START, MatrixTable };
