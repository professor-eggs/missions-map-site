import { createMemo } from "solid-js";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { homeCard, homeCardKey } from "@/ui/home-card.ts";
import type { HomeModel } from "@/ui/home-model.ts";
import type { Selection, SelectionStore } from "@/ui/selection-data.ts";
import { NOTHING, selectCity, selectCountry } from "@/ui/selection.ts";

/** The home page's state, as getters, and what changes it. */
interface HomeState {
  readonly model: () => HomeModel;
  readonly selection: () => Selection;
  readonly card: () => ReturnType<typeof homeCard>;
  /** Which card is open: "city:<id>", "country:<id>", or "" for none. */
  readonly cardKey: () => string;
  readonly openCity: (cityId: string, fromCountryCard: boolean) => void;
  readonly openCountry: (sourceId: string) => void;
  readonly close: () => void;
}

/**
 * The home page's state: what is open, kept in the URL by the caller.
 * @param atlas The public data set, as a getter.
 * @param model The page's lookups, built once by the site, as a getter.
 * @param store What is open, and how to change it, as a getter.
 * @returns The state, as getters, and what changes it.
 */
function useHomeState(
  atlas: () => DisplayedAtlas,
  model: () => HomeModel,
  store: () => SelectionStore,
): HomeState {
  function selection(): Selection {
    return store().selection();
  }
  function setSelection(next: Selection): void {
    store().setSelection(next);
  }
  const card = createMemo(() => homeCard(model(), atlas(), selection()));
  return {
    card,
    cardKey: () => homeCardKey(card()),
    close: (): void => {
      setSelection(NOTHING);
    },
    model,
    openCity: (cityId: string, fromCountryCard: boolean): void => {
      const hostedSources = model().cities.get(cityId)?.sourceIds ?? new Set<string>();
      setSelection(selectCity(selection(), { cityId, fromCountryCard, hostedSources }));
    },
    openCountry: (sourceId: string): void => {
      setSelection(selectCountry(selection(), sourceId));
    },
    selection,
  };
}

export { useHomeState };
