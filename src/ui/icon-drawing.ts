/** One Lucide icon's drawing: a list of SVG elements and their attributes. */
type IconDrawing = readonly (readonly [
  string,
  Readonly<Record<string, string | number | undefined>>,
])[];

export type { IconDrawing };
