import type { JSX } from "@solidjs/web";
import { CircleQuestionMark, Undo2 } from "lucide";
import { onSettled } from "solid-js";

import { AppTools } from "@/ui/app-tools.tsx";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import { homeRoute } from "@/ui/route.ts";
import { SiteLink } from "@/ui/site-link.tsx";
import { StackToggle } from "@/ui/stack-toggle.tsx";
import { ThemeToggle } from "@/ui/theme-toggle.tsx";

/** What the header shows and reports. */
interface SiteHeaderProps {
  /** The line under the title: what the site shows, in numbers. */
  readonly summary: string;
  /** The home page's switches: flags or names on the columns, and the map or the globe. */
  readonly showNames: boolean;
  readonly onNames: () => void;
  /** Whether the globe shows, rather than the flat map, here or when the visitor left home. */
  readonly globe: boolean;
  readonly onGlobe: () => void;
  /** Whether the home page is showing; elsewhere its tools slide away behind the About switch. */
  readonly home: boolean;
  /** Whether About is showing, so its switch shows the back arrow in front. */
  readonly about: boolean;
  /** Goes to About, or from About back to home as it was left. */
  readonly onPage: () => void;
  /** Reports the title block's height whenever it changes, for the title's fold on phones. */
  readonly onTitleHeight: (height: number) => void;
}

/**
 * Watches the title block's height (it changes as the title and summary rewrap) and reports it.
 * Test DOMs may lack ResizeObserver; there nothing is reported.
 * @param title The title block, once drawn.
 * @param report Where the height goes.
 */
function useTitleHeight(
  title: () => HTMLElement | undefined,
  report: (height: number) => void,
): void {
  onSettled((): (() => void) => {
    const block = title();
    const watches =
      block && "ResizeObserver" in globalThis
        ? [
            new ResizeObserver(() => {
              report(block.offsetHeight);
            }),
          ]
        : [];
    for (const watch of watches) {
      watch.observe(block ?? document.body);
    }
    return () => {
      for (const watch of watches) {
        watch.disconnect();
      }
    };
  });
}

/**
 * The switch between the app and About: a question mark in front away from About, and on About
 * a curved back arrow (Lucide undo-2) that returns to the app (Xavier, 2026-12-04). The sources
 * page and not found also go to About from here.
 * @param props The header's props.
 * @returns The button.
 */
function PageToggle(props: Pick<SiteHeaderProps, "about" | "globe" | "onPage">): JSX.Element {
  const messages = useMessages();
  return (
    <StackToggle
      current={props.about ? "about" : "app"}
      options={[
        { icon: CircleQuestionMark, key: "app" },
        { icon: Undo2, key: "about" },
      ]}
      label={messages.pageLabel(props.about, props.globe)}
      onNext={props.onPage}
    />
  );
}

/**
 * The banner, drawn once for every page so its title and right edge never move: the title (a
 * link home), the summary line, the app's tools (the city search and the home page's switches),
 * the switch to About and back, and the theme button at the far right. Away from home
 * the app's tools slide behind the page switch and fold away; they slide back out on home.
 * @param props The summary and the home page's switches.
 * @returns The header.
 */
function SiteHeader(props: SiteHeaderProps): JSX.Element {
  const messages = useMessages();
  const found: { title?: HTMLElement } = {};
  useTitleHeight(
    () => found.title,
    (height) => {
      props.onTitleHeight(height);
    },
  );
  return (
    <header class="site-header">
      <div
        ref={(title) => {
          found.title = title;
        }}
      >
        <h1>
          <SiteLink to={homeRoute({}, props.globe)} class="home-link" text={messages.siteTitle} />
        </h1>
        <p class="summary">{props.summary}</p>
      </div>
      <div class="tools">
        <AppTools
          home={props.home}
          showNames={props.showNames}
          onNames={props.onNames}
          globe={props.globe}
          onGlobe={props.onGlobe}
        />
        <PageToggle about={props.about} globe={props.globe} onPage={props.onPage} />
        <ThemeToggle />
      </div>
    </header>
  );
}

export { SiteHeader };
