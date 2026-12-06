import { createContext, useContext } from "solid-js";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";

/**
 * The public data set, as a getter, for site-wide parts such as the header's city search. A
 * getter, because the atlas arrives asynchronously and must be read inside a tracking scope.
 * No default.
 */
const AtlasContext = createContext<() => DisplayedAtlas>();

/**
 * The public data set the site shows.
 * @returns The atlas, as a getter.
 */
function useAtlas(): () => DisplayedAtlas {
  return useContext(AtlasContext);
}

export { AtlasContext, useAtlas };
