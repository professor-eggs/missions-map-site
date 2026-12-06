/** A display grouping of host countries, such as "Europe". Regions sort by `order`. */
interface Region {
  readonly id: string;
  readonly name: string;
  readonly order: number;
}

export type { Region };
