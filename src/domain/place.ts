/** A named point on the map, such as a country's capital. WGS84 decimal degrees. */
interface Place {
  readonly name: string;
  readonly lat: number;
  readonly lng: number;
}

export type { Place };
