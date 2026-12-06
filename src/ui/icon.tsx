import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import type { IconDrawing } from "@/ui/icon-drawing.ts";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Builds one SVG element of an icon.
 * @param tag The element name.
 * @param attributes Its attributes.
 * @returns The element.
 */
function svgElement(
  tag: string,
  attributes: Readonly<Record<string, string | number | undefined>>,
): Element {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === "string" || typeof value === "number") {
      element.setAttribute(name, String(value));
    }
  }
  return element;
}

/**
 * A Lucide icon (ISC licence), drawn from the `lucide` package's icon data: the Solid wrapper
 * package needs Solid 1. Icons are decoration, so they are hidden from assistive technology;
 * the control around one carries the label.
 * @param props The drawing and an optional extra class.
 * @returns The icon.
 */
function Icon(props: Readonly<{ drawing: IconDrawing; class?: string }>): JSX.Element {
  return (
    <svg
      class={["icon", props.class ?? ""]}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <For each={props.drawing}>{([tag, attributes]) => svgElement(tag, attributes)}</For>
    </svg>
  );
}

export { Icon };
