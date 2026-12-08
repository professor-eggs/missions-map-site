import type { Correction } from "@/domain/correction.ts";
import type { MissionRef } from "@/domain/shows-mission.ts";

/** A request the Worker makes to Turnstile: always a POST with a text body. */
interface Outgoing {
  readonly method: "POST";
  readonly body: string;
  readonly headers: Readonly<Record<string, string>>;
}

/** What taking a correction needs from the Worker's environment. */
interface CorrectionSetup {
  /** Reads the Turnstile secret (from the Secrets Store). */
  readonly turnstileSecret: () => Promise<string>;
  /** Stores a checked correction in the private corrections table; it throws when it cannot. */
  readonly save: (correction: Correction) => Promise<void>;
  /**
   * Whether the site shows this diplomatic mission, read from the public data; it throws when
   * the data cannot be read.
   */
  readonly showsMission: (mission: MissionRef) => Promise<boolean>;
  /**
   * Whether this visitor may send another correction now: Cloudflare's rate limit, counted per
   * visitor key (approximate, and per Cloudflare location). It may throw when the limit cannot
   * be read; the endpoint then lets the post through.
   */
  readonly withinLimit: (visitor: string) => Promise<boolean>;
  /** The network, so tests can stand in for Turnstile. */
  readonly send: (url: string, request: Outgoing) => Promise<Response>;
}

/** The parts of the request a correction needs. */
interface CorrectionRequest {
  readonly method: string;
  /** The raw body text; empty, with tooLarge set, when it passed the cap and was not read. */
  readonly body: string;
  readonly tooLarge: boolean;
  /** The Content-Type header, or empty. */
  readonly contentType: string;
  /** The Origin header, or empty; browsers send it with every POST. */
  readonly origin: string;
  /** The site's own origin and host name, from the request's URL. */
  readonly siteOrigin: string;
  readonly hostname: string;
  /** The visitor's address (CF-Connecting-IP), or empty. */
  readonly ip: string;
}

export type { CorrectionRequest, CorrectionSetup };
