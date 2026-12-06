import type { JSX } from "@solidjs/web";
import { Moon, Sun } from "lucide";
import { createSignal, onSettled } from "solid-js";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import { StackToggle } from "@/ui/stack-toggle.tsx";
import {
  applyTheme,
  nextTheme,
  saveTheme,
  shownTheme,
  systemPrefersDark,
  THEME_CHOICES,
  watchSystemTheme,
} from "@/ui/theme-choice.ts";

const THEME_ICONS = { dark: Moon, light: Sun } as const;

/**
 * The colour theme button: light or dark, starting from the system's until the visitor picks.
 * The choice is saved where storage allows.
 * @returns The button.
 */
function ThemeToggle(): JSX.Element {
  const messages = useMessages();
  const [theme, setTheme] = createSignal(
    shownTheme(() => globalThis.localStorage, systemPrefersDark),
  );
  onSettled(() =>
    watchSystemTheme(
      () => globalThis.localStorage,
      (choice) => {
        setTheme(choice);
      },
    ),
  );
  return (
    <StackToggle
      current={theme()}
      options={THEME_CHOICES.map((key) => ({ icon: THEME_ICONS[key], key }))}
      label={messages.themeLabel(
        messages.themeNames[theme()],
        messages.themeNames[nextTheme(theme())],
      )}
      onNext={() => {
        const choice = nextTheme(theme());
        applyTheme(() => document.documentElement, choice);
        saveTheme(() => globalThis.localStorage, choice);
        setTheme(choice);
      }}
    />
  );
}

export { ThemeToggle };
