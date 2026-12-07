import type { JSX } from "@solidjs/web";

import { useNavigation } from "@/ui/navigation.ts";
import type { Route } from "@/ui/route-data.ts";
import { routePath } from "@/ui/route.ts";

/** What a site link points at and shows. */
interface SiteLinkProps {
  readonly to: Route;
  /** A section on the target page, e.g. "corrections". */
  readonly hash?: string;
  readonly class?: string;
  readonly text: string;
}

/** The parts of a click that decide who handles it. */
interface ClickKeys {
  readonly button: number;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}

/**
 * Whether a click should be left to the browser: another button, or a modifier key asking for
 * a new tab or window.
 * @param click The click.
 * @returns True when the browser should handle it.
 */
function isBrowserClick(click: ClickKeys): boolean {
  return click.button !== 0 || click.metaKey || click.ctrlKey || click.shiftKey || click.altKey;
}

/**
 * A link to another page of the site. A plain click moves there without reloading; a click
 * with a modifier (new tab, new window) is left to the browser, which loads the same URL.
 * @param props The target and the link's text.
 * @returns The link.
 */
function SiteLink(props: SiteLinkProps): JSX.Element {
  const navigation = useNavigation();
  function href(): string {
    return typeof props.hash === "string"
      ? `${routePath(props.to)}#${props.hash}`
      : routePath(props.to);
  }
  function current(): Readonly<Record<string, string>> {
    /* A link to a section names a place on the page, not the page itself. */
    const here =
      navigation.route().page === props.to.page &&
      props.to.page !== "home" &&
      typeof props.hash !== "string";
    return here ? { "aria-current": "page" } : {};
  }
  return (
    <a
      href={href()}
      class={props.class}
      {...current()}
      onClick={(event) => {
        if (!isBrowserClick(event)) {
          event.preventDefault();
          navigation.go(props.to, props.hash);
        }
      }}
    >
      {props.text}
    </a>
  );
}

export { SiteLink };
