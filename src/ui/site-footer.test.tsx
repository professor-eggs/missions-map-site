import { render } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import { EN } from "@/ui/i18n/en.ts";
import { MessagesContext } from "@/ui/i18n/messages-context.ts";
import { NavigationContext } from "@/ui/navigation.ts";
import { HOME_ROUTE } from "@/ui/route.ts";
import { SiteFooter } from "@/ui/site-footer.tsx";

/**
 * Renders the footer.
 * @returns The host and what removes the footer.
 */
function showFooter(): { host: HTMLElement; dispose: () => void } {
  const host = document.createElement("div");
  const dispose = render(
    () => (
      <MessagesContext value={EN}>
        <NavigationContext value={{ go: vi.fn<() => void>(), route: () => HOME_ROUTE }}>
          <SiteFooter updatedOn="2026-12-01" />
        </NavigationContext>
      </MessagesContext>
    ),
    host,
  );
  return { dispose, host };
}

describe("site footer", () => {
  it("links to the corrections page", () => {
    expect.hasAssertions();
    const { dispose, host } = showFooter();
    expect(host.querySelector("a[href='/corrections']")).not.toBeNull();
    expect(host.querySelectorAll("a[href^='/about#']")).toHaveLength(0);
    dispose();
  });

  it("links to the sources and licences page", () => {
    expect.hasAssertions();
    const { dispose, host } = showFooter();
    expect(host.querySelector("a[href='/credits']")?.textContent).toBe(EN.dataLicence);
    dispose();
  });

  it("links to the project sponsor's LinkedIn profile right after the credit", () => {
    expect.hasAssertions();
    const { dispose, host } = showFooter();
    const [credit, sponsor] = host.querySelectorAll(".footer-links a");
    expect(credit?.textContent).toBe(EN.credit);
    expect(sponsor?.textContent).toBe(EN.sponsor);
    expect(sponsor?.getAttribute("href")).toMatch(/^https:\/\/www\.linkedin\.com\/in\/[\w%-]+$/u);
    dispose();
  });

  it("links to the source code on GitHub", () => {
    expect.hasAssertions();
    const { dispose, host } = showFooter();
    expect(
      host.querySelector("a[href='https://github.com/professor-eggs/missions-map-site']")
        ?.textContent,
    ).toBe(EN.sourceCode);
    dispose();
  });
});
