/**
 * The little the Worker needs from Cloudflare's cache (`caches.default`): look a URL up, and
 * store a response for it. Tests pass an in-memory stand-in.
 */
interface ResponseCache {
  readonly match: (url: string) => Promise<Response | undefined>;
  /** Stores the response `copy` makes, so the original can still go to the visitor. */
  readonly put: (url: string, copy: () => Response) => Promise<void>;
}

export type { ResponseCache };
