/** A mission type, as the database stores it. */
type MissionType =
  | "unspecified"
  | "embassy"
  | "high_commission"
  | "permanent_mission"
  | "consulate_general"
  | "consulate"
  | "other";

export type { MissionType };
