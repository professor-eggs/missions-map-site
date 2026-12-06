import { render } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import type { Source } from "@/domain/source.ts";
import { ColumnHead } from "@/ui/column-head.tsx";

const ANTIGUA: Source = {
  id: "ATG",
  kind: "state",
  name: "Antigua and Barbuda",
  order: 1,
  shortName: "Antigua",
};
const OECS: Source = {
  id: "OECS",
  kind: "organization",
  name: "Organisation of Eastern Caribbean States",
  order: 15,
  shortName: "OECS",
};

/**
 * Renders one column head in a table.
 * @param source The column's source.
 * @param showNames Whether names replace flags.
 * @returns The head's button, and what removes it.
 */
function head(
  source: Source,
  showNames: boolean,
): { button: () => HTMLElement | null; dispose: () => void } {
  const host = document.createElement("table");
  const dispose = render(
    () => (
      <thead>
        <tr>
          <ColumnHead
            source={source}
            showNames={showNames}
            selected={false}
            onCountry={vi.fn<() => void>()}
          />
        </tr>
      </thead>
    ),
    host,
  );
  return { button: () => host.querySelector("button"), dispose };
}

describe("column head with names shown", () => {
  it("shows a country's full name from the data, not its short name", () => {
    expect.hasAssertions();
    const { button, dispose } = head(ANTIGUA, true);
    expect(button()?.textContent).toBe("Antigua and Barbuda");
    expect(button()?.getAttribute("aria-label")).toBe("Antigua and Barbuda");
    dispose();
  });

  it("keeps an organisation's acronym, with its full name in the label", () => {
    expect.hasAssertions();
    const { button, dispose } = head(OECS, true);
    expect(button()?.textContent).toBe("OECS");
    expect(button()?.getAttribute("aria-label")).toBe(
      "OECS, Organisation of Eastern Caribbean States",
    );
    dispose();
  });
});
