import type { DisplayedMission } from "@/domain/displayed-atlas.ts";
import type { Source } from "@/domain/source.ts";

/** Whose diplomatic mission a city-card row shows, and whether to name its kind. */
type RowLabelProps = Readonly<{ source: Source; mission: DisplayedMission; named: boolean }>;

export type { RowLabelProps };
