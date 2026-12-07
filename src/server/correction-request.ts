import type { CorrectionRequest } from "./correction-types.ts";
import { readCapped } from "./read-capped.ts";

/**
 * The largest body the Worker reads, in bytes: the form's longest fields at four bytes a
 * character, a Turnstile token and room for the JSON around them.
 */
const MAX_BODY_BYTES = 32_768;

/**
 * Reads a POST body up to the cap. A body that breaks off part way (the client went away) reads
 * as empty text, which the endpoint then refuses as unreadable.
 * @param incoming The incoming request, as a getter.
 * @param length Its Content-Length header, or empty.
 * @returns The text, or that it was too large.
 */
async function readBody(
  incoming: () => Request,
  length: string,
): Promise<Awaited<ReturnType<typeof readCapped>>> {
  try {
    const read = await readCapped({ body: () => incoming().body, length }, MAX_BODY_BYTES);
    return read;
  } catch {
    return { text: "", tooLarge: false };
  }
}

/**
 * The parts of an incoming request the corrections endpoint checks. A POST body is read only
 * up to the cap, so an oversized one is refused before it fills the Worker's memory.
 * @param incoming The incoming request, as a getter.
 * @returns What answerCorrection takes.
 */
async function correctionRequest(incoming: () => Request): Promise<CorrectionRequest> {
  const request = incoming();
  const url = new URL(request.url);
  function header(name: string): string {
    return request.headers.get(name) ?? "";
  }
  const read =
    request.method === "POST"
      ? await readBody(() => request, header("Content-Length"))
      : { text: "", tooLarge: false as const };
  return {
    body: read.tooLarge ? "" : read.text,
    contentType: header("Content-Type"),
    hostname: url.hostname,
    ip: header("CF-Connecting-IP"),
    method: request.method,
    origin: header("Origin"),
    siteOrigin: url.origin,
    tooLarge: read.tooLarge,
  };
}

export { correctionRequest };
