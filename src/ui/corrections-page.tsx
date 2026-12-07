import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";
import { CorrectionForm } from "@/ui/correction-form.tsx";
import { formTopic } from "@/ui/form-topic.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import type { Route } from "@/ui/route-data.ts";
import { routePath } from "@/ui/route.ts";

/**
 * The corrections page: a short line on what to send, then the form, on a page of its own
 * rather than on About (Xavier, 2026-12-04). A city card's "suggest a map location" opens it
 * filled in for that diplomatic mission. Each corrections address gets a fresh form, so text
 * typed about one mission is never sent under another, and a sent form can be used again.
 * @param props The data (for the names the form shows) and the route (for what it is about).
 * @returns The page.
 */
function CorrectionsPage(props: Readonly<{ atlas: DisplayedAtlas; route: Route }>): JSX.Element {
  const messages = useMessages();
  return (
    <main id="main" class="reading" tabindex="-1">
      <h2 id="corrections-title">{messages.correctionsTitle}</h2>
      <p>{messages.correctionsIntro}</p>
      <For each={[routePath(props.route)]}>
        {() => <CorrectionForm topic={formTopic(props.route, props.atlas, messages)} />}
      </For>
    </main>
  );
}

export { CorrectionsPage };
