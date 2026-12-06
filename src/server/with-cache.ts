import type { ResponseCache } from "./response-cache.ts";

const OK = 200;
/** The paths whose successful answers are kept in Cloudflare's cache. */
const CACHED_PATHS: ReadonlySet<string> = new Set(["/api/atlas"]);

/** The two parts of a request the cache looks at. */
interface Read {
  readonly method: string;
  readonly url: string;
}

/** Everything a cached answer needs from the Worker. */
interface CacheContext {
  readonly cache: ResponseCache;
  /** Lets the cache write finish after the response is sent (`ctx.waitUntil`). */
  readonly later: (work: Promise<void>) => void;
}

/**
 * Answers a read of a cached path from Cloudflare's cache when it can, and otherwise stores a
 * successful answer for next time. The key is the path alone (no query string, always GET), so
 * neither a HEAD request nor a made-up `?x=1` can force a database read.
 * @param request The request.
 * @param context The cache and the Worker's waitUntil.
 * @param produce Makes the answer when the cache has none.
 * @returns The response.
 */
async function withCache(
  request: Read,
  context: CacheContext,
  produce: () => Promise<Response>,
): Promise<Response> {
  const url = new URL(request.url);
  const readable = request.method === "GET" || request.method === "HEAD";
  if (!readable || !CACHED_PATHS.has(url.pathname)) {
    const response = await produce();
    return response;
  }
  const key = `${url.origin}${url.pathname}`;
  const hit = await context.cache.match(key);
  if (hit instanceof Response) {
    return hit;
  }
  const response = await produce();
  if (response.status === OK) {
    context.later(context.cache.put(key, () => response.clone()));
  }
  return response;
}

export { withCache };
