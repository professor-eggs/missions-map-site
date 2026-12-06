import type { Setter } from "solid-js";

/** What a key's action works through: the search's signal setters, and picking a city. */
interface ComboSetters {
  readonly setQuery: Setter<string>;
  readonly setOpen: Setter<boolean>;
  readonly setActive: Setter<number>;
  readonly pick: (index: number) => void;
}

export type { ComboSetters };
