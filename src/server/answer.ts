import { loadPublicAtlas } from "@/data/load-public-atlas.ts";
import type { SqlSource } from "@/data/sql-source.ts";

import { logError } from "./log.ts";

const OK = 200;
const NOT_FOUND = 404;
const METHOD_NOT_ALLOWED = 405;
const SERVER_ERROR = 500;
const READ_METHODS: ReadonlySet<string> = new Set(["GET", "HEAD"]);
/**
 * Browsers may reuse the atlas for five minutes; the Worker keeps it in Cloudflare's cache for
 * the same time (see with-cache.ts), so most requests never reach D1.
 */
const ATLAS_CACHE = "public, max-age=300";
/** Errors are never cached anywhere, so a passing failure does not outlive its cause. */
const NO_STORE = "no-store";

/**
 * A JSON response with the headers every API answer carries.
 * @param body What to send.
 * @param status The HTTP status.
 * @param headers Extra headers.
 * @returns The response.
 */
function json(body: unknown, status: number, headers: Readonly<Record<string, string>>): Response {
  return Response.json(body, {
    headers: { "X-Content-Type-Options": "nosniff", ...headers },
    status,
  });
}

/**
 * A JSON error that no cache keeps.
 * @param message What went wrong, for the visitor.
 * @param status The HTTP status.
 * @param headers Extra headers.
 * @returns The response.
 */
function failure(
  message: string,
  status: number,
  headers: Readonly<Record<string, string>> = {},
): Response {
  return json({ error: message }, status, { "Cache-Control": NO_STORE, ...headers });
}

/** One API route: the response it gives a read request. */
type Route = (db: SqlSource) => Response | Promise<Response>;

/**
 * Answers with the public atlas, or a 500 when the data does not validate. The problems go to
 * the Worker log, never to the visitor.
 * @param db The database.
 * @returns The response.
 */
async function atlasRoute(db: SqlSource): Promise<Response> {
  const loaded = await loadPublicAtlas(db);
  if (!loaded.ok) {
    logError("The atlas did not validate", loaded.problems);
    return failure("Data unavailable", SERVER_ERROR);
  }
  return json(loaded.atlas, OK, { "Cache-Control": ATLAS_CACHE });
}

/** The read-only routes, by path. */
const ROUTES: ReadonlyMap<string, Route> = new Map<string, Route>([
  ["/api/atlas", atlasRoute],
  ["/api/health", (): Response => json({ ok: true }, OK, { "Cache-Control": NO_STORE })],
]);

/**
 * Answers an API request. The API is read-only, so anything but GET or HEAD is refused.
 * @param method The request method.
 * @param path The request path.
 * @param db The database.
 * @returns A JSON response.
 */
async function answer(method: string, path: string, db: SqlSource): Promise<Response> {
  const route = ROUTES.get(path);
  if (typeof route !== "function") {
    return failure("Not found", NOT_FOUND);
  }
  if (!READ_METHODS.has(method)) {
    return failure("Method not allowed", METHOD_NOT_ALLOWED, { Allow: "GET, HEAD" });
  }
  try {
    return await route(db);
  } catch (error) {
    logError("The API request failed", error);
    return failure("Data unavailable", SERVER_ERROR);
  }
}

export { answer };
