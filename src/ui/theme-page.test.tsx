import { describe, expect, it } from "vitest";

import { applyTheme } from "@/ui/theme-choice.ts";

describe("theme on the page", () => {
  it("colours the browser's bar like the page", () => {
    expect.hasAssertions();
    const page = document.documentElement;
    document.head.innerHTML = '<meta name="theme-color" content="#0d1f2a" />';
    page.style.setProperty("--paper", "#f7f4ec");
    applyTheme(() => page, "light");
    expect(page.dataset["theme"]).toBe("light");
    expect(document.querySelector("meta")?.content).toBe("#f7f4ec");
    page.removeAttribute("style");
    delete page.dataset["theme"];
    document.head.replaceChildren();
  });
});
