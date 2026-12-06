import { isDisplayed } from "@/domain/is-displayed.ts";

import type { ProblemLog } from "./problem-log.ts";
import { rowReader } from "./row-reader.ts";
import { isMissionStatus, isMissionType } from "./vocabulary.ts";

/**
 * The date the public data last changed: the newest verification of a displayed mission. A
 * re-checked consulate or closed post does not move it. Never "today".
 * @param rows The newest verification date per mission type and status.
 * @param problems Where to record problems.
 * @returns The date (ISO 8601), or empty text and a problem when no displayed mission has one.
 */
function parseUpdatedOn(rows: readonly unknown[], problems: ProblemLog): string {
  const dates = rows.flatMap((row, index) => {
    const read = rowReader(row, `updated_on row ${String(index + 1)}`, problems);
    const type = read.text("mission_type");
    const status = read.text("status");
    const date = read.optionalText("updated_on");
    const known = isMissionType(type) && isMissionStatus(status);
    return known && isDisplayed({ status, type }) && date !== "" ? [date] : [];
  });
  const newest = dates.toSorted().at(-1) ?? "";
  if (newest === "") {
    problems.add("No displayed mission has a verification date");
  }
  return newest;
}

export { parseUpdatedOn };
