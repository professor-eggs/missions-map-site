import type { DisplayedAtlas } from "@/domain/displayed-atlas.ts";

import { parsePublishedAtlas } from "./parse-published-atlas.ts";

/** The path the Worker serves the public atlas on. */
const ATLAS_PATH = "/api/atlas";

/**
 * The response's JSON body.
 * @param response The response.
 * @returns The parsed body.
 * @throws {Error} When the body is not JSON (for example an HTML page served in its place).
 */
async function jsonOf(response: Response): Promise<unknown> {
  try {
    const body: unknown = await response.json();
    return body;
  } catch (error) {
    throw new Error("The atlas response was not JSON", { cause: error });
  }
}

/**
 * Fetches the public atlas from the Worker and checks it before anything renders it.
 * @param load The fetch function to use (the browser's, or a stand-in in tests).
 * @returns The atlas.
 * @throws {Error} When the request fails or the response does not validate. The message can
 *   quote server-supplied values: log it, and never put it into the page as HTML.
 */
async function fetchAtlas(load: typeof fetch): Promise<DisplayedAtlas> {
  const response = await load(ATLAS_PATH, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`The atlas request failed with status ${String(response.status)}`);
  }
  const body = await jsonOf(response);
  const received = parsePublishedAtlas(body);
  if (!received.ok) {
    throw new Error(`The atlas did not validate: ${received.problems.join("; ")}`);
  }
  return received.atlas;
}

export { fetchAtlas };
