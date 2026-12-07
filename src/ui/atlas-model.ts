import { buildMatrix } from "@/domain/build-matrix.ts";
import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { homeModel } from "@/ui/home-model.ts";

/**
 * The home page's lookups for the displayed data.
 * @param atlas The displayed data.
 * @returns The lookups.
 */
function atlasModel(atlas: DisplayedAtlas): ReturnType<typeof homeModel> {
  return homeModel(buildMatrix(atlas));
}

export { atlasModel };
