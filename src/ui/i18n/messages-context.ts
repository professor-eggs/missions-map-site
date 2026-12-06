import { createContext, useContext } from "solid-js";

import type { Messages } from "./messages.ts";

/** The active catalogue. It has no default, so a component outside the provider fails loudly. */
const MessagesContext = createContext<Messages>();

/**
 * The active catalogue, for components that show text.
 * @returns The messages.
 */
function useMessages(): Messages {
  return useContext(MessagesContext);
}

export { MessagesContext, useMessages };
