import { saveCorrection } from "@/data/correction-store.ts";
import { loadPublicAtlas } from "@/data/load-public-atlas.ts";
import { showsMission } from "@/domain/shows-mission.ts";

import type { CorrectionSetup } from "./correction-types.ts";
import { logError } from "./log.ts";

/**
 * What the corrections form needs from the Worker's environment: the Turnstile secret from the
 * Secrets Store, the public data, the database and the network.
 * @param env The Worker's bindings.
 * @returns The setup.
 */
function correctionSetup(env: Readonly<Env>): CorrectionSetup {
  return {
    save: async (correction): Promise<void> => {
      await saveCorrection(env.DB, correction, new Date().toISOString());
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

export { correctionSetup };
