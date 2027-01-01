import { describe, expect, it } from "vitest";

import { nextTheme, savedTheme, saveTheme } from "./theme-choice.ts";

/**
 * Storage the browser has blocked: even reading `localStorage` throws.
 * @returns Never.
 * @throws {Error} Always.
 */
function blocked(): Storage {
  throw new Error("SecurityError: storage is blocked");
}

/**
 * Storage that holds one saved theme, or an empty one.
 * @param value What is saved.
 * @returns The storage.
 */
function holding(value: string): Pick<Storage, "getItem"> {
  return { getItem: (): string => value };
}

describe("theme choice", () => {
  it("is dark until the visitor picks, and when reading storage throws", () => {
    expect.hasAssertions();
    expect(savedTheme(() => holding(""))).toBe("dark");
    expect(savedTheme(blocked)).toBe("dark");
  });

  it("keeps the visitor's pick", () => {
    expect.hasAssertions();
    expect(savedTheme(() => holding("light"))).toBe("light");
    expect(savedTheme(() => holding("dark"))).toBe("dark");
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
