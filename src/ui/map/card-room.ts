import { createContext, useContext } from "solid-js";

/**
 * How a card tells the page that it was minimised or brought back. On phones the map is raised
 * while a card is open; a minimised card gives that room back to the table (Xavier, 2026-12-06).
 */
interface CardRoom {
  readonly report: (minimised: boolean) => void;
}

/** Outside a page that listens (a test, a docked card on its own), a report goes nowhere. */
const CardRoomContext = createContext<CardRoom>({
  report: (): void => {
    // Nothing listens.
  },
});

/**
 * Where the open card reports being minimised.
 * @returns The page's listener.
 */
function useCardRoom(): CardRoom {
  return useContext(CardRoomContext);
}

export { type CardRoom, CardRoomContext, useCardRoom };
