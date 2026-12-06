/** The gap between a dot and the card it opens, in pixels. */
const GAP = 18;
/** The card keeps this far from the map's edges. */
const MARGIN = 12;
/** Room kept below the dot, so the dot itself stays visible under the card. */
const BELOW_DOT = 28;
const HALF = 0.5;

/** Where to put a card: its top-left corner, whether it hangs below the dot, its pointer. */
interface CardPlacement {
  readonly left: number;
  readonly top: number;
  readonly below: boolean;
  /** Where along the card's width the dot is, so it opens from that point. */
  readonly originX: number;
}

/** What placing a card needs: the dot's screen position, the card's size, the map's width. */
interface PlacementInput {
  readonly dotX: number;
  readonly dotY: number;
  readonly cardWidth: number;
  readonly cardHeight: number;
  readonly mapWidth: number;
}

/**
 * Places a card above its dot, or below it when there is no room above, and inside the map
 * sideways (the approved moodboard's placement).
 * @param input The dot, the card and the map.
 * @returns The placement.
 */
function placeCard(input: PlacementInput): CardPlacement {
  const { cardHeight, cardWidth, dotX, dotY, mapWidth } = input;
  const below = dotY - cardHeight - GAP < MARGIN;
  const left = Math.max(MARGIN, Math.min(mapWidth - cardWidth - MARGIN, dotX - cardWidth * HALF));
  return {
    below,
    left,
    originX: Math.max(0, Math.min(cardWidth, dotX - left)),
    top: below ? dotY + GAP : dotY - cardHeight - GAP,
  };
}

/**
 * How far down the map the dot should come to rest so that the card above it fits in the
 * visible map: the card and dot are centred together vertically.
 * @param cardHeight The card's height.
 * @param mapHeight The map's height.
 * @returns The dot's y position, in pixels from the map's top.
 */
function restingDotY(cardHeight: number, mapHeight: number): number {
  const block = cardHeight + GAP + BELOW_DOT;
  return MARGIN + Math.max(0, (mapHeight - MARGIN - MARGIN - block) * HALF) + cardHeight + GAP;
}

export { placeCard, restingDotY };
