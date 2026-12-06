import type { ComboAction } from "@/ui/combobox-action.ts";

/** The suggestion list's state, as the keys see it. */
interface ComboState {
  readonly open: boolean;
  /** The highlighted suggestion, or -1 for none. */
  readonly active: number;
  readonly count: number;
}

const NONE: ComboAction = { kind: "none" };

/** Each key the search box handles, as in the ARIA combobox pattern. */
const KEYS: Readonly<Record<string, (state: ComboState) => ComboAction>> = {
  ArrowDown: (state) => ({
    active: Math.min(state.count - 1, state.open ? state.active + 1 : 0),
    kind: "move",
  }),
  ArrowUp: (state) => ({
    active: Math.min(state.count - 1, Math.max(0, state.active - 1)),
    kind: "move",
  }),
  Enter: (state) =>
    state.open && state.active >= 0 && state.active < state.count
      ? { index: state.active, kind: "pick" }
      : NONE,
  Escape: (state) => (state.open ? { kind: "close" } : { kind: "clear" }),
};

/**
 * What a key press does in the city search: arrows move through the suggestions (opening the
 * list; -1 when there are none), Enter picks the highlighted one, Escape closes the list, then
 * clears the box.
 * @param key The key's name.
 * @param state The list's state.
 * @returns The action; "none" for keys the box leaves to the browser.
 */
function comboAction(key: string, state: ComboState): ComboAction {
  const action = KEYS[key];
  return Object.hasOwn(KEYS, key) && action ? action(state) : NONE;
}

export { comboAction };
