/** A city that hosts at least one diplomatic mission, or could. */
interface City {
  /** Stable slug, `<iso2>-<name>`, such as "gb-london". Also the URL slug. */
  readonly id: string;
  readonly name: string;
  readonly countryIso3: string;
  /** Official short country name, from the data. */
  readonly countryName: string;
  /**
   * Shown instead of the country name where set: the name of the organisation the row is labelled
   * with (cities.label_organization_id, migration 0004), such as "United Nations" for New York.
   * Absent for most cities. Never hard-coded.
   */
  readonly label?: string;
  readonly regionId: string;
  /** WGS84 decimal degrees. */
  readonly lat: number;
  readonly lng: number;
}

export type { City };
