import { createMemo } from "solid-js";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { atlasModel } from "@/ui/atlas-model.ts";
import type { HomeModel } from "@/ui/home-model.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";

/** What the frame derives from the data: the home page's lookups and the summary. */
interface FrameModel {
  readonly model: () => HomeModel;
  /** The line under the title. */
  readonly summary: () => string;
}

/**
 * The frame's derived data, built once per data set.
 * @param atlas The displayed data.
 * @returns The lookups and the summary line.
 */
function useFrameModel(atlas: () => DisplayedAtlas): FrameModel {
  const messages = useMessages();
  const model = createMemo(() => atlasModel(atlas()));
  const summary = createMemo(() =>
    messages.summary({
      cities: model().dots.length,
      countries: model().countries,
      missions: atlas().missions.length,
      organizations: model().organizations,
    }),
  );
  return { model, summary };
}

export { useFrameModel };
