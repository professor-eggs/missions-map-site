import type { MapColours } from "./draw-map.ts";

/**
 * The theme's map colours, read from the CSS custom properties the stylesheet sets for light
 * and dark, so the canvas always matches the page.
 * @param root The element whose styles hold the properties, as a getter.
 * @returns The colours.
 */
function mapColours(root: () => Element): MapColours {
  const style = getComputedStyle(root());
  function read(name: string): string {
    return style.getPropertyValue(name).trim();
  }
  return {
    coast: read("--coast"),
    land: read("--land"),
    line: read("--line"),
    mark: read("--mark"),
    paper: read("--paper"),
    sea: read("--sea"),
  };
}

export { mapColours };
