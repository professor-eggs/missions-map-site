import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { EN } from "@/ui/i18n/en.ts";
import { MessagesContext } from "@/ui/i18n/messages-context.ts";
import { FlatCard } from "@/ui/map/flat-card.tsx";
import { createMapView } from "@/ui/map/map-attach.ts";
import type { MapContent } from "@/ui/map/map-view.ts";

/** The card needs no map content; the map shows none. */
const NOTHING_SHOWN: { readonly content?: MapContent } = {};

/**
 * Renders the flat map's card for Kingston, with what opens another card.
 * @returns The host, what opens another card, the map, and what removes the card.
 */
function showFlatCard(): {
  host: HTMLElement;
  openOther: () => void;
  view: ReturnType<typeof createMapView>;
  dispose: () => void;
} {
  const [openKey, setOpenKey] = createSignal("city:jm-kingston");
  const view = createMapView(() => NOTHING_SHOWN.content);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <MessagesContext value={EN}>
        <FlatCard
          openKey={openKey()}
          card={() => (
            <h2 id="card-title" tabindex="-1">
              Kingston
            </h2>
          )}
          summary={() => ({ sub: "Jamaica", title: "Kingston" })}
          onReset={vi.fn<() => void>()}
          view={view}
        />
      </MessagesContext>
    ),
    host,
  );
  return {
    dispose: (): void => {
      dispose();
      host.remove();
    },
    host,
    openOther: (): void => {
      setOpenKey("city:bb-bridgetown");
    },
    view,
  };
}

describe("flat map card drawer", () => {
  it("hands its card to the map and minimises into a drawer named after the card", () => {
    expect.hasAssertions();
    const { dispose, host, view } = showFlatCard();
    expect(view().card).toBe(host.querySelector(".card"));
    host.querySelector<HTMLButtonElement>(".card-min")?.click();
    flush();
    const drawer = host.querySelector<HTMLButtonElement>(".card-drawer");
    expect(host.querySelector(".card")?.classList.contains("minimised")).toBe(true);
    expect(drawer?.textContent).toContain("Kingston · Jamaica");
    expect(document.activeElement).toBe(drawer);
    dispose();
  });

  it("brings the sheet back when another card opens", () => {
    expect.hasAssertions();
    const { dispose, host, openOther } = showFlatCard();
    host.querySelector<HTMLButtonElement>(".card-min")?.click();
    flush();
    openOther();
    flush();
    expect(host.querySelector(".card")?.classList.contains("minimised")).toBe(false);
    expect(host.querySelector(".card-drawer")).toBeNull();
    dispose();
  });
});
