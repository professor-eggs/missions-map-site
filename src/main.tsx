import { render } from "@solidjs/web";

import { App } from "@/ui/app.tsx";
import { EN } from "@/ui/i18n/en.ts";
import { MessagesContext } from "@/ui/i18n/messages-context.ts";
import { applyTheme, savedTheme } from "@/ui/theme-choice.ts";

const root = document.querySelector("#app");
if (!root) {
  throw new Error("index.html has no #app element to render into");
}
// The visitor's saved theme, or dark with none. index.html has already set the page's colours.
applyTheme(
  () => document.documentElement,
  savedTheme(() => globalThis.localStorage),
);
// The static <title> in index.html is only the fallback before this runs.
document.title = EN.siteTitle;
render(
  () => (
    <MessagesContext value={EN}>
      <App load={globalThis.fetch.bind(globalThis)} />
    </MessagesContext>
  ),
  root,
);
