import type { CorrectionRequest, CorrectionSetup } from "./correction-types.ts";

const SITE = "https://caricom-missions-map.mangobyte.dev";
const HOST = "caricom-missions-map.mangobyte.dev";

/** A good post from the site's own form. */
const POST: CorrectionRequest = {
  body: JSON.stringify({
    message: "The embassy moved.",
    turnstileToken: "token",
  }),
  contentType: "application/json",
  hostname: HOST,
  ip: "203.0.113.9",
  method: "POST",
  origin: SITE,
  siteOrigin: SITE,
  tooLarge: false,
};

/** What the stand-in network was asked. */
interface Calls {
  readonly urls: string[];
  /** The missions looked up in the public data. */
  readonly looked: unknown[];
  /** The visitors counted by the rate limit. */
  readonly limited: string[];
  /** The corrections stored. */
  readonly saved: unknown[];
  readonly verified: string[];
}

/** Siteverify failing with a server error. */
const OUTAGE = "outage";

/** How the stand-in Turnstile, data and database answer. */
interface Answers {
  /** Siteverify's JSON answer, or OUTAGE for a server error. */
  readonly turnstile: unknown;
  /** Whether the database stores the correction (default yes), or OUTAGE when it fails. */
  readonly stored?: true | typeof OUTAGE;
  /** Whether the public data shows the mission (default yes), or OUTAGE when it cannot be read. */
  readonly shown?: boolean | typeof OUTAGE;
  /** Whether the rate limit lets the visitor through (default yes). */
  readonly within?: boolean | typeof OUTAGE;
}

const HUMAN = { action: "correction", hostname: HOST, success: true };

/**
 * A setup whose Turnstile, data, rate limit and database answer as told, recording what they
 * were asked.
 * @param answers What they answer.
 * @returns The setup and the calls it records.
 */
function setupWith(answers: Answers): { setup: CorrectionSetup; calls: Calls } {
  const calls: Calls = { limited: [], looked: [], saved: [], urls: [], verified: [] };
  async function send(
    url: string,
    init: Parameters<CorrectionSetup["send"]>[1],
  ): Promise<Response> {
    calls.urls.push(url);
    calls.verified.push(init.body);
    const turnstile: unknown = await Promise.resolve(answers.turnstile);
    return turnstile === OUTAGE
      ? Response.json({ "error-codes": ["internal-error"], success: false }, { status: 503 })
      : Response.json(turnstile);
  }
  return {
    calls,
    setup: {
      save: async (correction): Promise<void> => {
        const stored = await Promise.resolve(answers.stored ?? true);
        if (stored === OUTAGE) {
          throw new Error("D1 refused the write");
        }
        calls.saved.push(correction);
      },
      send,
      showsMission: async (mission): Promise<boolean> => {
        calls.looked.push(mission);
        const shown = await Promise.resolve(answers.shown ?? true);
        if (shown === OUTAGE) {
          throw new Error("D1 is down");
        }
        return shown;
      },
      turnstileSecret: async (): Promise<string> => {
        await Promise.resolve();
        return "secret";
      },
      withinLimit: async (visitor): Promise<boolean> => {
        calls.limited.push(visitor);
        const within = await Promise.resolve(answers.within ?? true);
        if (within === OUTAGE) {
          throw new Error("The rate limit is down");
        }
        return within;
      },
    },
  };
}

/** A map-location correction from a city card. */
const MAP_POST: CorrectionRequest = {
  ...POST,
  body: JSON.stringify({
    cityId: "us-new-york",
    message: "The mission moved.",
    missionType: "permanent_mission",
    sourceId: "BLZ",
    topic: "map-location",
    turnstileToken: "token",
  }),
};

export { HUMAN, MAP_POST, OUTAGE, POST, setupWith };
