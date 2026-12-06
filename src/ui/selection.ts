import type { Selection } from "@/ui/selection-data.ts";

/** A city being opened, and what decides whether the country view stays. */
interface CityPick {
  readonly cityId: string;
  /** The CARICOM countries (and the OECS) with a diplomatic mission in the city. */
  readonly hostedSources: ReadonlySet<string>;
  /** True when the city was picked from the country view's own list. */
  readonly fromCountryCard: boolean;
}

/** Nothing open. */
const NOTHING: Selection = {};

/**
 * Opens a city. The country view stays (its column marked) when the city was picked from its
 * list or holds one of its diplomatic missions; otherwise the city opens on its own.
 * @param current What is open now.
 * @param pick The city and how it was picked.
 * @returns What is open next.
 */
function selectCity(current: Selection, pick: CityPick): Selection {
  const { sourceId } = current;
  const keepsCountry =
    typeof sourceId === "string" && (pick.fromCountryCard || pick.hostedSources.has(sourceId));
  if (current.cityId === pick.cityId) {
    return keepsCountry ? { sourceId } : NOTHING;
  }
  return keepsCountry ? { cityId: pick.cityId, sourceId } : { cityId: pick.cityId };
}

/**
 * Opens a country view; clicking the open country again closes it.
 * @param current What is open now.
 * @param sourceId The country (or the OECS).
 * @returns What is open next.
 */
function selectCountry(current: Selection, sourceId: string): Selection {
  return current.sourceId === sourceId && typeof current.cityId !== "string"
    ? NOTHING
    : { sourceId };
}

export { NOTHING, selectCity, selectCountry };
