import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, For, Show } from "solid-js";

import { placeLabel } from "@/domain/place-label.ts";
import { useCitySearch } from "@/ui/city-search-state.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";

/**
 * The id of a suggestion, for aria-activedescendant.
 * @param box The search box's id.
 * @param index The suggestion's position.
 * @returns The id.
 */
function optionId(box: string, index: number): string {
  return `${box}-option-${index}`;
}

/**
 * Keeps the highlighted suggestion in view as the arrows move through a list that scrolls.
 * @param search The search's state.
 * @param box The search box's props, for its id.
 */
function followActive(
  search: ReturnType<typeof useCitySearch>,
  box: Readonly<{ id: string }>,
): void {
  createEffect(
    () => (search.open() ? search.active() : -1),
    (index) => {
      document.querySelector(`#${optionId(box.id, index)}`)?.scrollIntoView({ block: "nearest" });
    },
  );
}

/**
 * The suggestion list under the search box. Options take no focus: the box keeps it and points
 * at the highlighted option, as the ARIA combobox pattern asks. Pressing anywhere in the panel
 * keeps focus in the box, so the list stays open while it is used.
 * @param props The search's state and the box's id.
 * @returns The list.
 */
function Suggestions(
  props: Readonly<{ search: ReturnType<typeof useCitySearch>; box: string }>,
): JSX.Element {
  const messages = useMessages();
  return (
    <div
      class="combo-panel"
      hidden={!props.search.open()}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
    >
      <Show when={props.search.suggestions().near}>
        <p class="combo-note">{messages.searchNear}</p>
      </Show>
      <ul
        id={`${props.box}-list`}
        class="combo-list"
        role="listbox"
        aria-labelledby={`${props.box}-label`}
        hidden={props.search.suggestions().cities.length === 0}
      >
        <For each={props.search.suggestions().cities} keyed={(suggestion) => suggestion.city.id}>
          {(suggestion, index) => (
            <li
              id={optionId(props.box, index())}
              role="option"
              aria-selected={index() === props.search.active() ? "true" : "false"}
              onMouseMove={() => {
                props.search.hover(index());
              }}
              onClick={() => {
                props.search.pick(index());
              }}
            >
              <span class="option-name">{suggestion().city.name}</span>
              <span class="option-place">{placeLabel(suggestion().city)}</span>
            </li>
          )}
        </For>
      </ul>
      <Show when={props.search.suggestions().cities.length === 0}>
        <p class="combo-note">{messages.searchStatus(0, false)}</p>
      </Show>
    </div>
  );
}

/**
 * The search box's attributes that change as the list opens and moves. The box is expanded only
 * while there are options to move through, and names the highlighted option only while there is
 * one, so it never points at a missing element.
 * @param search The search's state.
 * @param box The search box's id.
 * @returns The attributes.
 */
function comboAttributes(
  search: ReturnType<typeof useCitySearch>,
  box: string,
): JSX.HTMLAttributes<HTMLInputElement> {
  const open = search.open() && search.suggestions().cities.length > 0;
  const active = search.active();
  return {
    "aria-expanded": open ? "true" : "false",
    ...(open && active >= 0 ? { "aria-activedescendant": optionId(box, active) } : {}),
  };
}

/**
 * What the status line reads out: how many cities the typed query found; nothing while the
 * box is closed or blank.
 * @param search The search's state.
 * @returns The line, as a getter.
 */
function searchStatus(search: ReturnType<typeof useCitySearch>): () => string {
  const messages = useMessages();
  return createMemo(() =>
    search.open() && search.query().trim() !== ""
      ? messages.searchStatus(search.suggestions().total, search.suggestions().near)
      : "",
  );
}

/**
 * A city search: an ARIA combobox with a ranked suggestion list and a status line that reads
 * out how many cities match.
 * @param props The box's id (unique on the page) and what picking a city does.
 * @returns The search box.
 */
function CitySearch(
  props: Readonly<{ id: string; onPick: (cityId: string) => void }>,
): JSX.Element {
  const messages = useMessages();
  const search = useCitySearch(props);
  followActive(search, props);
  const status = searchStatus(search);
  return (
    <div class="city-search">
      <label id={`${props.id}-label`} class="visually-hidden" for={props.id}>
        {messages.searchLabel}
      </label>
      <input
        id={props.id}
        type="search"
        role="combobox"
        autocomplete="off"
        spellcheck="false"
        placeholder={messages.searchPlaceholder}
        aria-autocomplete="list"
        aria-controls={`${props.id}-list`}
        {...comboAttributes(search, props.id)}
        value={search.query()}
        onInput={(event) => {
          search.type(event.currentTarget.value);
        }}
        onFocus={() => {
          search.focus();
        }}
        onBlur={() => {
          search.close();
        }}
        onKeyDown={(event) => {
          if (!event.isComposing && search.key(event.key)) {
            event.preventDefault();
          }
        }}
      />
      <Suggestions search={search} box={props.id} />
      <p class="visually-hidden" role="status">
        {status()}
      </p>
    </div>
  );
}

export { CitySearch };
