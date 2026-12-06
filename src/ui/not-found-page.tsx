import type { JSX } from "@solidjs/web";
import { onSettled } from "solid-js";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import { HOME_ROUTE } from "@/ui/route.ts";
import { SiteLink } from "@/ui/site-link.tsx";

/**
 * The page for an address the site does not have, or a city or country it does not know: a
 * short message and a link back to the map.
 * @returns The page.
 */
function NotFoundPage(): JSX.Element {
  const messages = useMessages();
  /* Unknown addresses still answer 200 (the Worker serves the app for every path), so search
     engines are told not to index this page while it shows. */
  onSettled(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
    return (): void => {
      robots.remove();
    };
  });
  return (
    <>
      <main id="main" class="reading" tabindex="-1">
        <h2>{messages.notFoundTitle}</h2>
        <p>{messages.notFoundText}</p>
        <p>
          <SiteLink to={HOME_ROUTE} text={messages.notFoundHome} />
        </p>
      </main>
    </>
  );
}

export { NotFoundPage };
