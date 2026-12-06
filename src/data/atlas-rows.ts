/** The raw rows of each atlas query, before parsing. */
interface AtlasRows {
  readonly regions: readonly unknown[];
  readonly sources: readonly unknown[];
  readonly cities: readonly unknown[];
  readonly missions: readonly unknown[];
  readonly updatedOn: readonly unknown[];
}

export type { AtlasRows };
