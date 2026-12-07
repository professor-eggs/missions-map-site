import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import type { Source } from "@/domain/source.ts";

/**
 * A source's flag, from the Commons files in public/flags (see data/flags/SOURCE.md), always
 * as an image so a file's own styles and titles stay out of the page. Its name from the data
 * is the text alternative and the tooltip, so hover and focus both show it. Organisations have
 * no approved flag and show their acronym as a badge instead, its name from the data as the
 * tooltip. Where the name is already written beside it, the flag is decorative and has no
 * text alternative, so screen readers do not read the name twice. Where the caller shows its
 * own name tip (the table's column heads), the flag has no title, so two tips never stack.
 * @param props The source, whether its name is already shown beside it, and whether the
 * caller shows its own tip.
 * @returns The flag.
 */
function Flag(
  props: Readonly<{ source: Source; decorative?: boolean; untitled?: boolean }>,
): JSX.Element {
  return (
    <Show
      when={props.source.kind === "state"}
      fallback={
        <span class="badge" {...(props.untitled === true ? {} : { title: props.source.name })}>
          {props.source.shortName}
        </span>
      }
    >
      <img
        class="flag"
        src={`/flags/${props.source.id}.svg`}
        alt={props.decorative === true ? "" : props.source.name}
        {...(props.untitled === true ? {} : { title: props.source.name })}
      />
    </Show>
  );
}

export { Flag };
