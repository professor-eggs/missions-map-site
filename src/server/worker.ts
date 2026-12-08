import { CORRECTIONS_PATH } from "@/domain/correction-contract.ts";

import { answer } from "./answer.ts";
import { correctionRequest } from "./correction-request.ts";
import { correctionSetup } from "./correction-setup.ts";
import { answerCorrection } from "./corrections.ts";
import type { ResponseCache } from "./response-cache.ts";
import { withCache } from "./with-cache.ts";

/** Cloudflare's cache for this zone, in the shape the Worker uses. */
const EDGE_CACHE: ResponseCache = {
  async match(url) {
    const hit = await caches.default.match(url);
    return hit;
  },
  async put(url, copy) {
    await caches.default.put(url, copy());
  },
};

/**
 * The Worker. Cloudflare serves the built site as static assets and runs this only for `/api`
 * and `/api/*` (see wrangler.jsonc).
 */
export default {
  async fetch(request, env, ctx): Promise<Response> {
    if (new URL(request.url).pathname === CORRECTIONS_PATH) {
      const corrected = await answerCorrection(
        await correctionRequest(() => request),
        correctionSetup(env),
      );
      return corrected;
    }
    const response = await withCache(
      request,
      {
        cache: EDGE_CACHE,
        later: (work) => {
          ctx.waitUntil(work);
        },
      },
      async () => {
        const answered = await answer(request.method, new URL(request.url).pathname, env.DB);
        return answered;
      },
    );
    return response;
  },
} satisfies ExportedHandler<Env>;
