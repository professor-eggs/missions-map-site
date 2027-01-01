import { describe, expect, it, vi } from "vitest";

import { showAt, stubAnimations } from "@/ui/app.fixture.tsx";
import { EN } from "@/ui/i18n/en.ts";

/**
 * Renders the app on About, with the stand-ins its search and links need.
 * @returns The host element and what removes the app and the stand-ins.
 */
function showAbout(): { host: HTMLElement; cleanup: () => void } {
  return showAt("/about");
}

describe("globe in the map's place", () => {
  it("switches the map for the globe, keeps the open card, and says when the globe fails", async () => {
    expect.hasAssertions();
    const restore = stubAnimations();
    const { cleanup, host } = showAt("/from/blz?view=map");
    const toggle = await vi.waitFor(() => {
      const found = host.querySelector<HTMLButtonElement>(
        `button[aria-label="${EN.viewLabel(false)}"]`,
      );
      expect(found).not.toBeNull();
      return found;
    });
    toggle?.click();
    await vi.waitFor(() => {
      expect(host.querySelector(".globe-pane [role=alert]")?.textContent).toBe(EN.globeFailed);
    });
    expect(host.querySelector(".globe-pane .card #card-title")?.textContent).toContain("Belize");
    expect(`${globalThis.location.pathname}${globalThis.location.search}`).toBe("/from/blz");
    expect(host.querySelector(".map-status")).toBeNull();
    restore();
    cleanup();
  });

  it("keeps focus on the view switch when it redraws an open card, both ways", async () => {
    expect.hasAssertions();
    const restore = stubAnimations();
    const { cleanup, host } = showAt("/from/blz?view=map");
    await vi.waitFor(() => {
      expect(document.activeElement?.id).toBe("card-title");
    });
    const toggle = host.querySelector<HTMLButtonElement>(
      `button[aria-label="${EN.viewLabel(false)}"]`,
    );
    toggle?.focus();
    toggle?.click();
    await vi.waitFor(() => {
      expect(host.querySelector(".globe-pane .card #card-title")).not.toBeNull();
    });
    expect(document.activeElement).toBe(toggle);
    toggle?.click();
    await vi.waitFor(() => {
      expect(host.querySelector(".map-status .card #card-title")).not.toBeNull();
    });
    expect(document.activeElement).toBe(toggle);
    expect(host.querySelector(".matrix th.corner")?.getAttribute("aria-label")).toBe(EN.cityColumn);
    restore();
    cleanup();
  });
});

describe("the view the site starts in", () => {
  it("is the globe, at the plain address and on the way home from another page", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAbout();
    await vi.waitFor(() => {
      expect(host.querySelector(".home-link")?.getAttribute("href")).toBe("/");
    });
    host.querySelector<HTMLAnchorElement>(".home-link")?.click();
    await vi.waitFor(() => {
      expect(host.querySelector(".globe-pane")).not.toBeNull();
    });
    expect(globalThis.location.search).toBe("");
    expect(host.querySelector(".map-status")).toBeNull();
    cleanup();
  });
});

describe("header between pages", () => {
  it("keeps the same header, with the app's tools folded away, between About and home", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAbout();
    const header = await vi.waitFor(() => {
      const found = host.querySelector("header.site-header");
      expect(found?.querySelector(".app-tools")?.classList.contains("folded")).toBe(true);
      return found;
    });
    expect(header?.querySelector(".app-tools")?.hasAttribute("inert")).toBe(true);
    host.querySelector<HTMLAnchorElement>(".home-link")?.click();
    await vi.waitFor(() => {
      expect(globalThis.location.pathname).toBe("/");
    });
    expect(host.querySelector("header.site-header")).toBe(header);
    expect(header?.querySelector(".app-tools")?.classList.contains("folded")).toBe(false);
    expect(header?.querySelector(".app-tools")?.hasAttribute("inert")).toBe(false);
    cleanup();
  });

  it("goes to About and back to what was open with the page switch", async () => {
    expect.hasAssertions();
    const restore = stubAnimations();
    const { cleanup, host } = showAt("/from/blz?view=map");
    const toApp = `button[aria-label="${EN.pageLabel(true, false)}"]`;
    const toAbout = `button[aria-label="${EN.pageLabel(false, false)}"]`;
    await vi.waitFor(() => {
      expect(host.querySelector(toAbout)).not.toBeNull();
    });
    host.querySelector<HTMLButtonElement>(toAbout)?.click();
    await vi.waitFor(() => {
      expect(globalThis.location.pathname).toBe("/about");
    });
    host.querySelector<HTMLButtonElement>(toApp)?.click();
    await vi.waitFor(() => {
      expect(`${globalThis.location.pathname}${globalThis.location.search}`).toBe(
        "/from/blz?view=map",
      );
    });
    restore();
    cleanup();
  });
});

describe("mission totals in the table", () => {
  it("ends each city's row with its count of sources and the foot with the grand total", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAt("/");
    const rows = await vi.waitFor(() => {
      const found = host.querySelectorAll("table.matrix tbody tr:not(.region)");
      expect(found.length).toBeGreaterThan(0);
      return [...found];
    });
    const marks = rows.map((row) => row.querySelectorAll(".yes").length);
    const totals = rows.map((row) => Number(row.lastElementChild?.textContent));
    expect(totals).toStrictEqual(marks);
    const corner = host.querySelector("table.matrix tfoot td.total");
    const grand = Number(corner?.querySelector("[aria-hidden]")?.textContent);
    expect(grand).toBe(marks.reduce((sum, count) => sum + count, 0));
    // Named as marks, so a screen reader hears what the bare number counts.
    expect(corner?.querySelector(".visually-hidden")?.textContent).toBe(
      `${String(grand)} in all, one for each mark in the table`,
    );
    cleanup();
  });
});
