import type { JSX } from "@solidjs/web";
import { createEffect, createUniqueId, onSettled } from "solid-js";

import { TURNSTILE_ACTION } from "@/domain/correction-contract.ts";
import { shownTheme, siteKeyFor, sizeFor, turnstileApi, whenTurnstile } from "@/ui/turnstile.ts";

/** The spam check's place; the form moves focus here when Send is pressed before it is done. */
const WIDGET_ID = "correction-turnstile";

/** What the spam check shows and reports. */
interface TurnstileWidgetProps {
  readonly label: string;
  /** Takes each solved check's token, and empty text when a check expires or fails. */
  readonly onToken: (token: string) => void;
  /**
   * Called when the check cannot load or fails with an error, so the form can point elsewhere;
   * a token arriving later means it works again.
   */
  readonly onUnavailable: () => void;
  /** How many sends began; each one spends the token, so the check starts again. */
  readonly round: number;
}

/** Where the widget goes, where its id goes once drawn, and whether the form has gone. */
interface Drawing {
  /**
   * A selector for this form's own place, unique to it, so a form that replaced another never
   * draws into the old one while both are briefly on the page.
   */
  readonly place: string;
  readonly removed: () => boolean;
  readonly keep: (widget: string) => void;
}

/**
 * Draws the widget once Turnstile's script is ready, and keeps its id.
 * @param props The widget's props.
 * @param drawing Where the id goes, and whether the form went before the script was ready.
 */
function drawWidget(props: TurnstileWidgetProps, drawing: Drawing): void {
  whenTurnstile(
    (api) => {
      const place = document.querySelector<HTMLElement>(drawing.place);
      if (drawing.removed() || !place) {
        return;
      }
      drawing.keep(
        api.render(drawing.place, {
          action: TURNSTILE_ACTION,
          callback: (token) => {
            props.onToken(token);
          },
          /* Turnstile retries on its own; until a check passes, the form says it cannot send. */
          "error-callback": () => {
            props.onToken("");
            props.onUnavailable();
          },
          "expired-callback": () => {
            props.onToken("");
          },
          sitekey: siteKeyFor(globalThis.location.hostname),
          /* The place itself is hidden while empty, so the width it will have is its parent's. */
          size: sizeFor(place.parentElement?.clientWidth ?? 0),
          theme: shownTheme(),
        }),
      );
    },
    () => {
      if (!drawing.removed()) {
        props.onToken("");
        props.onUnavailable();
      }
    },
  );
}

/**
 * Turnstile's spam check, drawn into the form once the page has settled. Each solved check
 * hands the form a token; an expired or failed check takes it back. A token is spent when the
 * Worker checks it, so each send starts the check again.
 * @param props The check's name, what takes the token, and when to start again.
 * @returns The widget's place.
 */
function TurnstileWidget(props: TurnstileWidgetProps): JSX.Element {
  const drawn = { removed: false, widget: "" };
  const instance = createUniqueId();
  onSettled(() => {
    drawWidget(props, {
      keep: (widget) => {
        drawn.widget = widget;
      },
      place: `[data-turnstile="${instance}"]`,
      removed: () => drawn.removed,
    });
    return (): void => {
      drawn.removed = true;
      const api = turnstileApi();
      if (api !== false && drawn.widget !== "") {
        api.remove(drawn.widget);
      }
    };
  });
  createEffect(
    () => props.round,
    (round) => {
      const api = turnstileApi();
      if (round > 0 && api !== false && drawn.widget !== "") {
        api.reset(drawn.widget);
        props.onToken("");
      }
    },
  );
  return (
    <div
      id={WIDGET_ID}
      data-turnstile={instance}
      class="turnstile"
      role="group"
      aria-label={props.label}
      tabindex="-1"
    />
  );
}

export { TurnstileWidget, WIDGET_ID };
