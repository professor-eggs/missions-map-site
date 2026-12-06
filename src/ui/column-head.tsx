import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import type { Source } from "@/domain/source.ts";
import { Flag } from "@/ui/flag.tsx";

/**
 * The name a column head shows when names replace flags: a country's full name from the data
 * (the review asked for "Antigua and Barbuda", not "Antigua", 2026-12-03), and an
 * organisation's acronym, since its full name is too long for a column.
 * @param source The column's source.
 * @returns The name.
 */
function shownName(source: Source): string {
  return source.kind === "state" ? source.name : source.shortName;
}

/**
 * A column head's accessible name: the full name from the data, starting with any text the
 * head shows (the organisation's acronym), so voice control can say what it sees (WCAG 2.5.3).
 * @param source The column's source.
 * @param showNames Whether the head shows the name instead of the flag.
 * @returns The name.
 */
function headLabel(source: Source, showNames: boolean): string {
  /* An organisation's badge shows its acronym in both modes. */
  const shown = showNames || source.kind !== "state" ? shownName(source) : source.name;
  return shown === source.name ? source.name : `${shown}, ${source.name}`;
}

/**
 * The column header: a button that opens the country view, showing the flag or the name.
 * @param props The source, whether names are shown, whether it is open, and the click handler.
 * @returns The header cell.
 */
function ColumnHead(
  props: Readonly<{
    source: Source;
    showNames: boolean;
    selected: boolean;
    onCountry: (sourceId: string) => void;
  }>,
): JSX.Element {
  return (
    <th scope="col" class={{ "col-on": props.selected }}>
      <button
        type="button"
        class="col-head"
        aria-pressed={props.selected ? "true" : "false"}
        aria-label={headLabel(props.source, props.showNames)}
        onClick={() => {
          props.onCountry(props.source.id);
        }}
        onBlur={(event) => {
          event.currentTarget.classList.remove("tip-off");
        }}
        onMouseLeave={(event) => {
          event.currentTarget.classList.remove("tip-off");
        }}
      >
        <Show
          when={props.showNames}
          fallback={
            <>
              <Flag source={props.source} untitled />
              {/* Shown on hover and on keyboard focus, which a title tooltip never is. */}
              <span class="col-tip" aria-hidden="true">
                {props.source.name}
              </span>
            </>
          }
        >
          <span class="col-name">{shownName(props.source)}</span>
        </Show>
      </button>
    </th>
  );
}

export { ColumnHead };
