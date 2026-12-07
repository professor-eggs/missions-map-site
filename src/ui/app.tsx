import type { JSX } from "@solidjs/web";
import { createMemo, Errored, Loading } from "solid-js";

import { fetchAtlas } from "@/data/fetch-atlas.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import { loadShapes } from "@/ui/map/load-shapes.ts";
import { Site } from "@/ui/site.tsx";

/**
 * The page while the data loads, or when it fails: the title and one fixed status line. An
 * error's own message can quote server data, so it is never shown.
 * @param props The status line.
 * @returns The page.
 */
function Status(props: Readonly<{ text: string }>): JSX.Element {
  const messages = useMessages();
  return (
    <>
      <header class="site-header">
        <div>
          <h1>{messages.siteTitle}</h1>
        </div>
      </header>
      <main id="main" class="status">
        <p role="status">{props.text}</p>
      </main>
    </>
  );
}

/**
 * The app: starts loading the atlas and the world's outlines together, and shows the home
 * page as soon as the atlas arrives. The map waits for the outlines behind its own boundary.
 * @param props The fetch function to load with (the browser's, or a stand-in in tests).
 * @returns The page.
 */
function App(props: Readonly<{ load: typeof fetch }>): JSX.Element {
  const messages = useMessages();
  const atlas = createMemo(async () => {
    const loaded = await fetchAtlas(props.load);
    return loaded;
  });
  const shapes = createMemo(async () => {
    const loaded = await loadShapes(props.load);
    return loaded;
  });
  return (
    <Errored fallback={<Status text={messages.loadFailed} />}>
      <Loading fallback={<Status text={messages.loading} />}>
        <Site atlas={atlas()} shapes={shapes()} load={props.load} />
      </Loading>
    </Errored>
  );
}

export { App };
