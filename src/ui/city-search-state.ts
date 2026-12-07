import { createMemo, createSignal } from "solid-js";

import { buildMatrix } from "@/domain/build-matrix.ts";
import { rankCities } from "@/domain/rank-cities.ts";
import type { CitySuggestions } from "@/domain/ranked-city.ts";
import { useAtlas } from "@/ui/atlas-context.ts";
import type { ComboSetters } from "@/ui/combo-setters.ts";
import type { ComboAction } from "@/ui/combobox-action.ts";
import { comboAction } from "@/ui/combobox-keys.ts";

/** How many suggestions the list shows. */
const LIMIT = 8;

/** The city search's state, as getters, and what changes it. */
interface CitySearchState {
  readonly query: () => string;
  readonly open: () => boolean;
  /** The highlighted suggestion, or -1 for none. */
  readonly active: () => number;
  readonly suggestions: () => CitySuggestions;
  readonly type: (text: string) => void;
  readonly focus: () => void;
  readonly close: () => void;
  /** Highlights the suggestion under the pointer. */
  readonly hover: (index: number) => void;
  /**
   * Handles a key press.
   * @returns True when the key was used, so the browser's default is prevented.
   */
  readonly key: (key: string) => boolean;
  readonly pick: (index: number) => void;
}

/**
 * Carries out what a key asked for.
 * @param action The key's action.
 * @param set The search's setters.
 */
function applyAction(action: ComboAction, set: ComboSetters): void {
  if (action.kind === "move") {
    set.setOpen(true);
    set.setActive(action.active);
  } else if (action.kind === "pick") {
    set.pick(action.index);
  } else if (action.kind === "close") {
    set.setOpen(false);
  } else if (action.kind === "clear") {
    set.setQuery("");
  }
}

/**
 * Which suggestion typing highlights: the first real match, so Enter opens it. Never a near
 * spelling, which the person must choose on purpose, and nothing for an emptied box, whose
 * list is only the busiest cities.
 * @param suggestions The suggestions for the new query.
 * @param text The new query.
 * @returns The index, or -1 for none.
 */
function firstMatch(suggestions: CitySuggestions, text: string): number {
  const none = suggestions.near || suggestions.cities.length === 0 || text.trim() === "";
  return none ? -1 : 0;
}

/**
 * The header city search's state: the typed query, its ranked suggestions, whether the list
 * is open and which suggestion is highlighted.
 * @param handlers What picking a city does, with its id.
 * @returns The state.
 */
function useCitySearch(handlers: Readonly<{ onPick: (cityId: string) => void }>): CitySearchState {
  const atlas = useAtlas();
  const matrix = createMemo(() => buildMatrix(atlas()));
  const [query, setQuery] = createSignal("");
  const [open, setOpen] = createSignal(false);
  const [chosen, setActive] = createSignal(-1);
  const suggestions = createMemo(() => rankCities(matrix(), query(), LIMIT));
  const active = createMemo(() => Math.min(chosen(), suggestions().cities.length - 1));
  function pick(index: number): void {
    const suggestion = suggestions().cities[index];
    if (suggestion) {
      setQuery("");
      setOpen(false);
      handlers.onPick(suggestion.city.id);
    }
  }
  const set: ComboSetters = { pick, setActive, setOpen, setQuery };
  return {
    active,
    close: (): void => {
      setOpen(false);
    },
    focus: (): void => {
      setActive(-1);
      setOpen(true);
    },
    hover: (index): void => {
      setActive(index);
    },
    key: (key): boolean => {
      const state = { active: active(), count: suggestions().cities.length, open: open() };
      const action = comboAction(key, state);
      applyAction(action, set);
      return action.kind !== "none";
    },
    open,
    pick,
    query,
    suggestions,
    type: (text): void => {
      const next = rankCities(matrix(), text, LIMIT);
      setQuery(text);
      setActive(firstMatch(next, text));
      setOpen(true);
    },
  };
}

export { useCitySearch };
