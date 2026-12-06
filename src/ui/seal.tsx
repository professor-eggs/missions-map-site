import type { JSX } from "@solidjs/web";
import { createUniqueId } from "solid-js";

/** The ring of the seal, which its lettering follows. */
const RING = "M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0";
/** The compass star at the centre. */
const STAR = "M100,46 L106,94 L154,100 L106,106 L100,154 L94,106 L46,100 L94,94 Z";
/** How far round the ring the lettering runs: its length, less the start offset of 2%. */
const LETTERING_LENGTH = "456";
/** The globe's meridians and parallels under the star. */
const GRID = "M60,80 Q100,72 140,80 M60,120 Q100,128 140,120";

/**
 * The site's seal, made up for it (Xavier chose it with About style C, 2026-12-03): a compass
 * star on a small globe, ringed by the project's name and credit. It names only the
 * project and MangoByte, never CARICOM or a government, so it cannot pass for an official
 * emblem. Decorative: the page's heading says what it is.
 * @param props The ring's lettering.
 * @returns The seal.
 */
function Seal(props: Readonly<{ lettering: string }>): JSX.Element {
  const ring = createUniqueId();
  return (
    <svg class="seal" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <path id={ring} d={RING} />
      </defs>
      <circle cx="100" cy="100" r="96" fill="var(--surface)" stroke="var(--ink)" stroke-width="2" />
      <circle
        cx="100"
        cy="100"
        r="90"
        fill="none"
        stroke="var(--ink)"
        stroke-width="0.8"
        stroke-dasharray="1.5 2.5"
      />
      <circle cx="100" cy="100" r="60" fill="none" stroke="var(--ink)" stroke-width="1.4" />
      <text
        class="seal-lettering"
        fill="var(--ink)"
        textLength={LETTERING_LENGTH}
        lengthAdjust="spacing"
      >
        {/* Spread to fill the ring whatever the font or language, so no letter falls off. */}
        <textPath href={`#${ring}`} startOffset="2%">
          {props.lettering}
        </textPath>
      </text>
      <g fill="none" stroke="var(--ink)" stroke-width="1">
        <circle cx="100" cy="100" r="44" />
        <ellipse cx="100" cy="100" rx="18" ry="44" />
        <ellipse cx="100" cy="100" rx="34" ry="44" />
        <line x1="56" y1="100" x2="144" y2="100" />
        <path d={GRID} />
      </g>
      <path d={STAR} fill="var(--ink)" opacity="0.9" />
      <circle
        cx="100"
        cy="100"
        r="5"
        fill="var(--surface)"
        stroke="var(--ink)"
        stroke-width="1.5"
      />
    </svg>
  );
}

export { Seal };
