import { loadPublicAtlas } from "@/data/load-public-atlas.ts";
import { CORRECTIONS_PATH } from "@/domain/correction-contract.ts";
import { showsMission } from "@/domain/shows-mission.ts";

import { answer } from "./answer.ts";
import { correctionRequest } from "./correction-request.ts";
import type { CorrectionSetup } from "./correction-types.ts";
import { answerCorrection } from "./corrections.ts";
import { logError } from "./log.ts";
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
 * What the corrections form needs from the Worker's environment: the addresses, the two secrets
 * from the Secrets Store, the public data and the network.
 * @param env The Worker's bindings.
 * @returns The setup.
 */
function correctionSetup(env: Readonly<Env>): CorrectionSetup {
  return {
    from: env.CORRECTIONS_FROM,
    resendKey: async (): Promise<string> => {
      const key = await env.RESEND_API_KEY.get();
      return key;
    },
    send: async (url, outgoing): Promise<Response> => {
      const response = await fetch(url, outgoing);
      return response;
    },
    showsMission: async (mission): Promise<boolean> => {
      const loaded = await loadPublicAtlas(env.DB);
      if (!loaded.ok) {
        logError("The atlas did not validate", loaded.problems);
        throw new Error("The atlas did not validate");
      }
      return showsMission(loaded.atlas, mission);
    },
    to: env.CORRECTIONS_TO,
    turnstileSecret: async (): Promise<string> => {
      const secret = await env.TURNSTILE_SECRET_KEY.get();
      return secret;
    },
    withinLimit: async (visitor): Promise<boolean> => {
      const { success } = await env.CORRECTIONS_LIMIT.limit({ key: visitor });
      return success;
    },
  };
}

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
