import { describe, expect, it, vi } from "vitest";

import { nextTheme, savedTheme, saveTheme, shownTheme, watchSystemTheme } from "./theme-choice.ts";

/**
 * Storage the browser has blocked: even reading `localStorage` throws.
 * @returns Never.
 * @throws {Error} Always.
 */
function blocked(): Storage {
  throw new Error("SecurityError: storage is blocked");
}

describe("theme choice", () => {
  it("falls back to the system theme when reading storage throws", () => {
    expect.hasAssertions();
    expect(savedTheme(blocked)).toBe("system");
    expect(shownTheme(blocked, () => true)).toBe("dark");
  });

  it("switches between light and dark only", () => {
    expect.hasAssertions();
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });

  it("still switches when saving is blocked", () => {
    expect.hasAssertions();
    expect(() => {
      saveTheme(blocked, "dark");
    }).not.toThrow();
  });
});

describe("following the system theme", () => {
  it("tells the button when the system turns dark, until the visitor picks", () => {
    expect.hasAssertions();
    const scheme = new EventTarget();
    vi.stubGlobal("matchMedia", () => Object.assign(scheme, { matches: true }));
    const seen = vi.fn<(choice: "light" | "dark") => void>();
    // One slot is enough: the theme is the only thing kept.
    const stored = { value: "" };
    const storage = {
      getItem: (): string => stored.value,
      setItem: (_key: string, value: string): void => {
        stored.value = value;
      },
    };
    const stop = watchSystemTheme(() => storage, seen);
    scheme.dispatchEvent(new Event("change"));
    saveTheme(() => storage, "light");
    scheme.dispatchEvent(new Event("change"));
    stop();
    vi.unstubAllGlobals();
    expect(seen).toHaveBeenCalledTimes(1);
    expect(seen).toHaveBeenCalledWith("dark");
  });
});
