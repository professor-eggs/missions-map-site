import { render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { EN } from "@/ui/i18n/en.ts";
import { MessagesContext } from "@/ui/i18n/messages-context.ts";
import { DockedCard } from "@/ui/map/docked-card.tsx";

/**
 * Renders a docked card with a title and a line under it.
 * @param drawer Whether the card can be minimised.
 * @returns The host and what removes the card.
 */
function showCard(drawer: boolean): { host: HTMLElement; dispose: () => void } {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <MessagesContext value={EN}>
        <DockedCard
          card={() => (
            <>
              <h2 id="card-title" tabindex="-1">
                Kingston
              </h2>
              <div class="card-sub">Jamaica</div>
            </>
          )}
          onReset={vi.fn<() => void>()}
          focus={false}
          {...(drawer
            ? {
                summary: (): { sub: string; title: string } => ({
                  sub: "Jamaica",
                  title: "Kingston",
                }),
              }
            : {})}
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
  };
}

describe("docked card drawer", () => {
  it("minimises into a drawer named after the card, and comes back from it", () => {
    expect.hasAssertions();
    const { dispose, host } = showCard(true);
    host.querySelector<HTMLButtonElement>(".card-min")?.click();
    flush();
    const drawer = host.querySelector<HTMLButtonElement>(".card-drawer");
    expect(host.querySelector(".card")?.classList.contains("minimised")).toBe(true);
    expect(drawer?.textContent).toContain("Kingston · Jamaica");
    expect(document.activeElement).toBe(drawer);
    drawer?.click();
    flush();
    expect(host.querySelector(".card-drawer")).toBeNull();
    expect(document.activeElement).toBe(host.querySelector(".card-min"));
    dispose();
  });

  it("has no minimise button where the card cannot be minimised", () => {
    expect.hasAssertions();
    const { dispose, host } = showCard(false);
    expect(host.querySelector(".card-min")).toBeNull();
    dispose();
  });
});

describe("docked card drawer and Escape", () => {
  it("hands focus back to the opener when Escape closes the card from its drawer", () => {
    expect.hasAssertions();
    const opener = document.createElement("button");
    const host = document.createElement("div");
    document.body.append(opener, host);
    opener.focus();
    const [open, setOpen] = createSignal(true);
    const dispose = render(
      () => (
        <MessagesContext value={EN}>
          <Show when={open()}>
            <DockedCard
              card={() => <h2 id="card-title">Kingston</h2>}
              onReset={() => {
                setOpen(false);
              }}
              focus
              summary={(): { sub: string; title: string } => ({
                sub: "Jamaica",
                title: "Kingston",
              })}
            />
          </Show>
        </MessagesContext>
      ),
      host,
    );
    host.querySelector<HTMLButtonElement>(".card-min")?.click();
    flush();
    host
      .querySelector(".card-drawer")
      ?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Escape" }));
    flush();
    expect(document.activeElement).toBe(opener);
    dispose();
    opener.remove();
    host.remove();
  });
});

/**
 * Renders a card that takes focus and starts out waiting.
 * @returns The host, what stops the wait, and what removes the card.
 */
function showWaitingCard(): { host: HTMLElement; dispose: () => void; rise: () => void } {
  const [waiting, setWaiting] = createSignal(true);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <MessagesContext value={EN}>
        <DockedCard
          card={() => (
            <h2 id="card-title" tabindex="-1">
              Kingston
            </h2>
          )}
          onReset={vi.fn<() => void>()}
          focus
          waiting={waiting()}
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
    rise: (): void => {
      setWaiting(false);
    },
  };
}

describe("docked card waiting for the globe's lines", () => {
  it("stays inert and leaves focus alone while it waits, then takes focus as it rises", () => {
    expect.hasAssertions();
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const { dispose, host, rise } = showWaitingCard();
    flush();
    const held = [
      document.activeElement === opener,
      host.querySelector(".card")?.hasAttribute("inert"),
    ];
    rise();
    flush();
    expect(held).toStrictEqual([true, true]);
    expect(document.activeElement?.id).toBe("card-title");
    expect(host.querySelector(".card")?.hasAttribute("inert")).toBe(false);
    dispose();
    opener.remove();
  });

  it("leaves focus where the visitor moved it during the wait", () => {
    expect.hasAssertions();
    const opener = document.createElement("button");
    const elsewhere = document.createElement("button");
    document.body.append(opener, elsewhere);
    opener.focus();
    const { dispose, rise } = showWaitingCard();
    flush();
    elsewhere.focus();
    rise();
    flush();
    expect(document.activeElement).toBe(elsewhere);
    dispose();
    opener.remove();
    elsewhere.remove();
  });
});
