/** The colour theme a visitor picked: light or dark (no "system" choice, Xavier, 2026-12-04). */
type ThemeChoice = "light" | "dark";

/** The order the theme button shows them in. */
const THEME_CHOICES: readonly ThemeChoice[] = ["light", "dark"];
/** The theme until the visitor picks one. index.html starts the page in it, before this runs. */
const DEFAULT_THEME: ThemeChoice = "dark";
const STORAGE_KEY = "theme";

/**
 * The other choice.
 * @param choice The current choice.
 * @returns The one the button switches to.
 */
function nextTheme(choice: ThemeChoice): ThemeChoice {
  return choice === "light" ? "dark" : "light";
}

/**
 * The theme to show: the visitor's saved choice, or dark while they have not picked one
 * (Xavier, 2027-01-01), whatever the system asks for. Storage can be missing or blocked
 * (private windows, blocked site data, where even reading `localStorage` throws), so any
 * failure means the default.
 * @param storage Where the choice is kept, as a getter read inside the guard.
 * @returns The theme.
 */
function savedTheme(storage: () => Pick<Storage, "getItem">): ThemeChoice {
  try {
    const saved = storage().getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/**
 * Remembers the choice for the next visit. A blocked storage only means it is not remembered.
 * @param storage Where the choice is kept, as a getter read inside the guard.
 * @param choice The choice.
 */
function saveTheme(storage: () => Pick<Storage, "setItem">, choice: ThemeChoice): void {
  try {
    storage().setItem(STORAGE_KEY, choice);
  } catch {
    // Nothing to do: the page still switches theme, it just will not remember.
  }
}

/**
 * Applies the choice to the page through the `data-theme` attribute the styles read, and gives
 * the browser's own bar the page's colour to match.
 * @param root The page's root element, as a getter.
 * @param choice The choice.
 */
function applyTheme(root: () => HTMLElement, choice: ThemeChoice): void {
  const page = root();
  page.dataset["theme"] = choice;
  page
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", getComputedStyle(page).getPropertyValue("--paper").trim());
}

export type { ThemeChoice };
export { applyTheme, DEFAULT_THEME, nextTheme, savedTheme, saveTheme, THEME_CHOICES };
