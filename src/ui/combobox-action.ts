/** What a key asks the search box to do. */
type ComboAction =
  | { readonly kind: "move"; readonly active: number }
  | { readonly kind: "pick"; readonly index: number }
  | { readonly kind: "close" }
  | { readonly kind: "clear" }
  | { readonly kind: "none" };

export type { ComboAction };
