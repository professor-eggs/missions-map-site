import { describe, expect, it, vi } from "vitest";

import { showAt, stubAnimations } from "@/ui/app.fixture.tsx";
import { EN } from "@/ui/i18n/en.ts";

/**
 * Clicks the header's About switch, found by its label.
 * @param host The rendered app, as a getter.
 * @param label The label the switch should have now.
 */
async function clickSwitch(host: () => HTMLElement, label: string): Promise<void> {
  const found = await vi.waitFor(() => {
    const button = host().querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    expect(button).not.toBeNull();
    return button;
  });
  found?.click();
}

/**
 * The address bar's path and query.
 * @returns The address.
 */
function address(): string {
  return `${globalThis.location.pathname}${globalThis.location.search}`;
}

describe("about switch", () => {
  it("goes back to the selection open last, not the one open first", async () => {
    expect.hasAssertions();
    const restore = stubAnimations();
    const { cleanup, host } = showAt("/from/blz");
    await vi.waitFor(() => {
      expect(host.querySelector("table.matrix")).not.toBeNull();
    });
    host.querySelector<HTMLAnchorElement>(".home-link")?.click();
    await vi.waitFor(() => {
      expect(address()).toBe("/");
    });
    await clickSwitch(() => host, EN.pageLabel(false, false));
    await vi.waitFor(() => {
      expect(address()).toBe("/about");
    });
    await clickSwitch(() => host, EN.pageLabel(true, false));
    await vi.waitFor(() => {
      expect(address()).toBe("/");
    });
    restore();
    cleanup();
  });

  it("goes to About from the sources page", async () => {
    expect.hasAssertions();
    const restore = stubAnimations();
    const { cleanup, host } = showAt("/credits");
    await clickSwitch(() => host, EN.pageLabel(false, false));
    await vi.waitFor(() => {
      expect(address()).toBe("/about");
    });
    restore();
    cleanup();
  });
});

describe("sources and licence page", () => {
  it("shows the licence and the other sources, with the licence marked", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAt("/credits");
    await vi.waitFor(() => {
      expect(host.querySelector("main h2")?.textContent).toBe(EN.creditsTitle);
    });
    expect(host.querySelector("#licence")).not.toBeNull();
    expect(host.querySelector("#sources")).not.toBeNull();
    expect(host.querySelector("a[rel='license']")?.getAttribute("href")).toBe(
      "https://creativecommons.org/licenses/by/4.0/",
    );
    cleanup();
  });

  it("opens from an old link to About's sources section", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAt("/about#sources");
    await vi.waitFor(() => {
      expect(host.querySelector("main h2")?.textContent).toBe(EN.creditsTitle);
    });
    expect(`${address()}${globalThis.location.hash}`).toBe("/credits#sources");
    cleanup();
  });
});

describe("about page as a despatch", () => {
  it("shows its title, the date stamp from the data, and a seal hidden from screen readers", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAt("/about");
    await vi.waitFor(() => {
      expect(host.querySelector(".letterhead h2")?.textContent).toBe(EN.aboutTitle);
    });
    expect(host.querySelector(".date-stamp")?.textContent).toBe(
      `${EN.stampLabel} ${EN.stampDate("2026-12-01")}`,
    );
    expect(host.querySelector(".seal")?.getAttribute("aria-hidden")).toBe("true");
    expect(host.querySelector(".despatch-margin")?.getAttribute("aria-hidden")).toBe("true");
    cleanup();
  });
});
