/*
 * Cloudflare Turnstile, the form's spam check: its script loads only when the form shows, and
 * the widget hands the form a token that the Worker checks with Turnstile before sending.
 */

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** The widget made for the site ("MangoByte Missions Map Contact Form"), valid on mangobyte.dev. */
const SITE_KEY = "0x4AAAAAAGb1kU9pJcS0VHxe";
/** Cloudflare's test key that always passes, for previews and local runs on other hosts. */
const TEST_SITE_KEY = "1x00000000000000000000AA";
const SITE_DOMAIN = "mangobyte.dev";

/** The part of Turnstile's browser API the form uses. */
interface TurnstileApi {
  readonly render: (
    /** A CSS selector for the element the widget goes in. */
    container: string,
    options: Readonly<{
      sitekey: string;
      /** Named so the Worker can check the token came from this form. */
      action: string;
      size: "normal" | "compact";
      theme: "light" | "dark";
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    }>,
  ) => string;
  readonly reset: (widgetId: string) => void;
  readonly remove: (widgetId: string) => void;
}

/**
 * Whether a value is Turnstile's API.
 * @param value The value of `window.turnstile`.
 * @returns True when it has the methods the form calls.
 */
function isTurnstile(value: unknown): value is TurnstileApi {
  return (
    typeof value === "object" &&
    value !== null &&
    "render" in value &&
    typeof value.render === "function" &&
    "reset" in value &&
    typeof value.reset === "function" &&
    "remove" in value &&
    typeof value.remove === "function"
  );
}

/**
 * The site key for this host: the real widget on the site's domain, the always-passing test
 * key elsewhere (the Worker's secret refuses test tokens, so nothing is sent from there).
 * @param hostname The page's host name.
 * @returns The key.
 */
function siteKeyFor(hostname: string): string {
  return hostname === SITE_DOMAIN || hostname.endsWith(`.${SITE_DOMAIN}`)
    ? SITE_KEY
    : TEST_SITE_KEY;
}

/** The widget's normal width; narrower places get its compact size. */
const NORMAL_WIDTH = 300;

/**
 * The widget's size for the width it has, so it never overflows a phone screen or a zoomed page.
 * @param width The width of its place, in CSS pixels.
 * @returns The size.
 */
function sizeFor(width: number): "normal" | "compact" {
  return width < NORMAL_WIDTH ? "compact" : "normal";
}

/**
 * The site's theme as shown now: the visitor's choice, or the system's when they made none.
 * @returns The theme.
 */
function shownTheme(): "light" | "dark" {
  const chosen = document.documentElement.dataset["theme"];
  if (chosen === "light" || chosen === "dark") {
    return chosen;
  }
  const dark =
    typeof globalThis.matchMedia === "function" &&
    globalThis.matchMedia("(prefers-color-scheme: dark)").matches;
  return dark ? "dark" : "light";
}

/**
 * Turnstile's API once its script has run, if it has.
 * @returns The API, or false before it has loaded.
 */
function turnstileApi(): TurnstileApi | false {
  const value: unknown = Reflect.get(globalThis, "turnstile");
  return isTurnstile(value) ? value : false;
}

/** Set once the script has failed to load, so a later form learns it at once. */
const loading = { failed: false };

/**
 * Loads Turnstile's script once, then hands over its API, or says it could not load. A script
 * that already failed fires no more events, so a later call is told straight away.
 * @param ready Takes the API.
 * @param failed Called when the script does not load.
 */
function whenTurnstile(ready: (api: TurnstileApi) => void, failed: () => void): void {
  const api = turnstileApi();
  if (api !== false) {
    ready(api);
    return;
  }
  if (loading.failed) {
    failed();
    return;
  }
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
  const script = existing ?? document.createElement("script");
  script.addEventListener("load", () => {
    const loaded = turnstileApi();
    if (loaded === false) {
      loading.failed = true;
      failed();
    } else {
      ready(loaded);
    }
  });
  script.addEventListener("error", () => {
    loading.failed = true;
    failed();
  });
  if (!existing) {
    script.src = SCRIPT;
    script.async = true;
    document.head.append(script);
  }
}

export { shownTheme, siteKeyFor, sizeFor, turnstileApi, whenTurnstile };
