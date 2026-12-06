/** The colour theme a visitor picked: light or dark (no "system" choice, Xavier, 2026-12-04). */
type ThemeChoice = "light" | "dark";

/** The order the theme button shows them in. */
const THEME_CHOICES: readonly ThemeChoice[] = ["light", "dark"];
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
 * The visitor's saved choice, or "system" while they have not picked one. Storage can be
 * missing or blocked (private windows, blocked site data, where even reading `localStorage`
 * throws), so any failure means "system".
 * @param storage Where the choice is kept, as a getter read inside the guard.
 * @returns The choice, or "system".
 */
function savedTheme(storage: () => Pick<Storage, "getItem">): ThemeChoice | "system" {
  try {
    const saved = storage().getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

/**
 * The theme showing: the saved choice, or until the visitor picks one, the system's.
 * @param storage Where the choice is kept, as a getter.
 * @param systemDark Whether the system asks for dark, as a getter.
 * @returns The theme.
 */
function shownTheme(
  storage: () => Pick<Storage, "getItem">,
  systemDark: () => boolean,
): ThemeChoice {
  const saved = savedTheme(storage);
  if (saved !== "system") {
    return saved;
  }
  return systemDark() ? "dark" : "light";
}

/**
 * Whether the system asks for a dark theme. Where matchMedia is missing (tests), it does not.
 * @returns True for dark.
 */
function systemPrefersDark(): boolean {
  return (
    typeof globalThis.matchMedia === "function" &&
    globalThis.matchMedia("(prefers-color-scheme: dark)").matches
  );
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
 * Applies the choice to the page through the `data-theme` attribute the styles read. With no
 * choice applied, the styles follow the system.
 * @param root The page's root element, as a getter.
 * @param choice The choice.
 */
function applyTheme(root: () => HTMLElement, choice: ThemeChoice): void {
  root().dataset["theme"] = choice;
}

/**
 * Calls back when the system's theme changes while the visitor has not picked one, so the
 * button keeps naming the theme the page shows. Where matchMedia is missing (tests), it never does.
 * @param storage Where a pick is kept, as a getter.
 * @param onChange Receives the theme the page now shows.
 * @returns What stops watching.
 */
function watchSystemTheme(
  storage: () => Pick<Storage, "getItem">,
  onChange: (choice: ThemeChoice) => void,
): () => void {
  if (typeof globalThis.matchMedia !== "function") {
    return (): void => {
      // Nothing was watched.
    };
  }
  const scheme = globalThis.matchMedia("(prefers-color-scheme: dark)");
  function follow(): void {
    if (savedTheme(storage) === "system") {
      onChange(scheme.matches ? "dark" : "light");
    }
  }
  scheme.addEventListener("change", follow);
  return (): void => {
    scheme.removeEventListener("change", follow);
  };
}

export type { ThemeChoice };
export {
  applyTheme,
  nextTheme,
  savedTheme,
  saveTheme,
  shownTheme,
  systemPrefersDark,
  THEME_CHOICES,
  watchSystemTheme,
};
