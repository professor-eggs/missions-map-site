import { render } from "@solidjs/web";
import { vi } from "vitest";

import { publishForTest, TEST_ATLAS } from "@/domain/test-atlas.fixture.ts";
import { App } from "@/ui/app.tsx";
import { EN } from "@/ui/i18n/en.ts";
import { MessagesContext } from "@/ui/i18n/messages-context.ts";

/* Helpers the app's tests share: stand-in fetches, the browser parts jsdom lacks, and
   rendering the app at an address. */

const SERVER_ERROR = 500;

/**
 * A fetch whose atlas loads but whose world outlines fail.
 * @param input What is fetched.
 * @returns The atlas for the API, a server error for anything else.
 */
async function mapFailing(input: unknown): Promise<Response> {
  await Promise.resolve();
  return input === "/api/atlas"
    ? Response.json(publishForTest(TEST_ATLAS))
    : new Response("", { status: SERVER_ERROR });
}

/** A ResizeObserver stand-in for jsdom, which has none. */
class QuietObserver {
  public readonly observe = vi.fn<() => void>();
  public readonly disconnect = vi.fn<() => void>();
}

/**
 * Renders the app with a stand-in fetch.
 * @param load The stand-in.
 * @returns The host element and what removes the app.
 */
function show(load: typeof fetch): { host: HTMLElement; dispose: () => void } {
  const host = document.createElement("div");
  const dispose = render(
    () => (
      <MessagesContext value={EN}>
        <App load={load} />
      </MessagesContext>
    ),
    host,
  );
  return { dispose, host };
}

/**
 * Shows the app at an address, with the browser methods jsdom lacks stubbed. Options keep
 * themselves in view with scrollIntoView, which jsdom does not have.
 * @param path The address to open.
 * @returns The rendered app, and a cleanup that puts the stubs, the page and the address back.
 */
function showAt(path: string): { host: HTMLElement; cleanup: () => void } {
  vi.stubGlobal("ResizeObserver", QuietObserver);
  vi.stubGlobal("scrollTo", vi.fn<() => void>());
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn<() => void>(),
  });
  globalThis.history.replaceState({}, "", path);
  const { dispose, host } = show(mapFailing);
  document.body.append(host);
  return {
    cleanup: (): void => {
      dispose();
      host.remove();
      Reflect.deleteProperty(Element.prototype, "scrollIntoView");
      globalThis.history.replaceState({}, "", "/");
      vi.unstubAllGlobals();
    },
    host,
  };
}

/**
 * Gives the test DOM the one Web Animations call the header's switches make (it has none).
 * @returns What takes it away again.
 */
function stubAnimations(): () => void {
  Object.defineProperty(Element.prototype, "getAnimations", {
    configurable: true,
    value: (): Animation[] => [],
  });
  return (): void => {
    Reflect.deleteProperty(Element.prototype, "getAnimations");
  };
}

export { mapFailing, QuietObserver, SERVER_ERROR, show, showAt, stubAnimations };
