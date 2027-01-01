import { describe, expect, it, vi } from "vitest";

import { mapFailing, QuietObserver, SERVER_ERROR, show, showAt } from "@/ui/app.fixture.tsx";
import { EN } from "@/ui/i18n/en.ts";

/**
 * A fetch that fails on the next tick with a server error whose body must never reach the page.
 * @returns The response.
 */
async function failing(): Promise<Response> {
  await Promise.resolve();
  return new Response("<b>server text</b>", { status: SERVER_ERROR });
}

describe("app", () => {
  it("shows the title and a loading line while the data loads", () => {
    expect.hasAssertions();
    const { dispose, host } = show(failing);
    expect([...host.querySelectorAll("h1")].map((heading) => heading.textContent)).toStrictEqual([
      EN.siteTitle,
    ]);
    expect(host.querySelector("[role=status]")?.textContent).toBe(EN.loading);
    expect(host.querySelectorAll("main")).toHaveLength(1);
    dispose();
  });

  it("shows a fixed message, never the error's own text, when loading fails", async () => {
    expect.hasAssertions();
    const { dispose, host } = show(failing);
    await vi.waitFor(() => {
      expect(host.querySelector("[role=status]")?.textContent).toBe(EN.loadFailed);
    });
    expect(host.innerHTML).not.toContain("server text");
    dispose();
  });
});

describe("app when the map's outlines fail", () => {
  it("keeps the table when only the map's outlines fail", async () => {
    expect.hasAssertions();
    vi.stubGlobal("ResizeObserver", QuietObserver);
    globalThis.history.replaceState({}, "", "/?view=map");
    const { dispose, host } = show(mapFailing);
    await vi.waitFor(() => {
      expect(host.querySelector(".map-status [role=status]")?.textContent).toBe(EN.mapFailed);
    });
    expect(host.querySelector("table.matrix")).not.toBeNull();
    dispose();
    vi.unstubAllGlobals();
  });

  it("opens a city's card from the table when the map has failed", async () => {
    expect.hasAssertions();
    vi.stubGlobal("ResizeObserver", QuietObserver);
    globalThis.history.replaceState({}, "", "/?view=map");
    const { dispose, host } = show(mapFailing);
    await vi.waitFor(() => {
      expect(host.querySelector(".map-status [role=status]")?.textContent).toBe(EN.mapFailed);
    });
    host.querySelector<HTMLButtonElement>(".matrix tbody th button")?.click();
    await vi.waitFor(() => {
      expect(host.querySelector(".card #card-title")).not.toBeNull();
    });
    expect(
      host.querySelectorAll(".card a[href^='https://www.google.com/maps']").length,
    ).toBeGreaterThan(0);
    dispose();
    vi.unstubAllGlobals();
  });
});

describe("city card links", () => {
  it("offers a location suggestion, not a Maps link, for a mission with no place id", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAt("/city/us-new-york");
    await vi.waitFor(() => {
      expect(host.querySelector(".card #card-title")?.textContent).toBe("New York");
    });
    const rows = [...host.querySelectorAll(".card li")];
    const belize = rows.find((row) => row.textContent.includes("Belize"));
    const jamaica = rows.find((row) => row.textContent.includes("Jamaica"));
    expect(belize?.querySelector("a[href^='https://www.google.com/maps']")).toBeNull();
    const chip = belize?.querySelector<HTMLAnchorElement>("a.suggest");
    expect(chip?.getAttribute("href")).toBe(
      "/corrections?city=us-new-york&source=blz&suggest=map-location&type=permanent_mission",
    );
    expect(chip?.textContent).toBe(EN.suggestMapLocation);
    expect(jamaica?.querySelector("a[href^='https://www.google.com/maps']")).not.toBeNull();
    expect(jamaica?.querySelector("a.suggest")).toBeNull();
    cleanup();
  });
});

/**
 * Types into the header's city search once it appears.
 * @param host The rendered app, as a getter.
 * @param text What to type.
 */
async function typeSearch(host: () => HTMLElement, text: string): Promise<void> {
  const box = await vi.waitFor(() => {
    const found = host().querySelector<HTMLInputElement>("#city-search");
    expect(found).not.toBeNull();
    return found;
  });
  box?.focus();
  box?.setRangeText(text, 0, box.value.length, "end");
  box?.dispatchEvent(new InputEvent("input", { bubbles: true }));
}

describe("app navigation", () => {
  it("moves focus to the map page's main content when leaving not found for home", async () => {
    expect.hasAssertions();
    vi.stubGlobal("ResizeObserver", QuietObserver);
    vi.stubGlobal("scrollTo", vi.fn<() => void>());
    globalThis.history.replaceState({}, "", "/city/xx-nowhere");
    const { dispose, host } = show(mapFailing);
    document.body.append(host);
    await vi.waitFor(() => {
      expect(host.querySelector("main h2")?.textContent).toBe(EN.notFoundTitle);
    });
    host.querySelector<HTMLAnchorElement>("main a[href='/']")?.click();
    await vi.waitFor(() => {
      expect(document.activeElement?.id).toBe("main");
    });
    expect(globalThis.location.pathname).toBe("/");
    expect(host.querySelector("table.matrix")).not.toBeNull();
    dispose();
    host.remove();
    vi.unstubAllGlobals();
  });
});

/**
 * Presses a key in the header's city search.
 * @param key The key's name.
 */
function press(key: string): void {
  document
    .querySelector("#city-search")
    ?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key }));
}

/**
 * Renders the app's home page, with the stand-ins its search and links need.
 * @returns The host element and what removes the app and the stand-ins.
 */
function showHome(): { host: HTMLElement; cleanup: () => void } {
  return showAt("/");
}

describe("header city search", () => {
  it("opens a near spelling only when the person chooses it", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showHome();
    await typeSearch(() => host, "bogata");
    await vi.waitFor(() => {
      expect(host.querySelector("[role='status']")?.textContent).toBe(
        "No city matches. 1 similar name",
      );
    });
    const box = host.querySelector<HTMLInputElement>("#city-search");
    expect(box?.hasAttribute("aria-activedescendant")).toBe(false);
    press("ArrowDown");
    await vi.waitFor(() => {
      expect(box?.getAttribute("aria-activedescendant")).toBe("city-search-option-0");
    });
    press("Enter");
    await vi.waitFor(() => {
      expect(globalThis.location.pathname).toBe("/city/co-bogota");
    });
    expect(host.querySelector<HTMLInputElement>("#city-search")?.value).toBe("");
    cleanup();
  });

  it("opens nothing on Enter once the box is emptied", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showHome();
    await typeSearch(() => host, "b");
    await typeSearch(() => host, "");
    await vi.waitFor(() => {
      expect(host.querySelector("#city-search")?.hasAttribute("aria-activedescendant")).toBe(false);
    });
    press("Enter");
    expect(globalThis.location.pathname).toBe("/");
    cleanup();
  });
});
