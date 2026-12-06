import { parseCorrection } from "@/data/parse-correction.ts";
import { REFUSALS, TOKEN_FIELD, TURNSTILE_ACTION } from "@/domain/correction-contract.ts";
import { correctionEmail } from "@/domain/correction-email.ts";
import type { Correction } from "@/domain/correction.ts";

import type { CorrectionRequest, CorrectionSetup } from "./correction-types.ts";
import { logError } from "./log.ts";
import { visitorKey } from "./visitor-key.ts";

const OK = 200;
const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const METHOD_NOT_ALLOWED = 405;
const CONFLICT = 409;
const TOO_LARGE = 413;
const UNSUPPORTED_TYPE = 415;
const TOO_MANY = 429;
const BAD_GATEWAY = 502;
/**
 * How long a visitor over the limit should wait, in seconds: the limit's period in
 * wrangler.jsonc (ratelimits), which must change with it, as must correctionForm.tooMany.
 */
const RETRY_AFTER_SECONDS = "60";
/** Turnstile's tokens are at most this long; anything longer is not one. */
const MAX_TOKEN_LENGTH = 2048;
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND = "https://api.resend.com/emails";

/**
 * A JSON answer no cache keeps.
 * @param body What to send.
 * @param status The HTTP status.
 * @param headers Any further headers.
 * @returns The response.
 */
function reply(
  body: unknown,
  status: number,
  headers: Readonly<Record<string, string>> = {},
): Response {
  return Response.json(body, {
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers },
    status,
  });
}

/**
 * Whether siteverify's answer accepts the token for this site and this form.
 * @param outcome The parsed answer.
 * @param hostname The host the form was served from.
 * @returns True when the token is good here.
 */
function acceptedHere(outcome: unknown, hostname: string): boolean {
  if (typeof outcome !== "object" || outcome === null) {
    return false;
  }
  const answer: ReadonlyMap<string, unknown> = new Map(Object.entries(outcome));
  return (
    answer.get("success") === true &&
    answer.get("hostname") === hostname &&
    answer.get("action") === TURNSTILE_ACTION
  );
}

/**
 * Asks Turnstile whether the form's token came from a person on this site. Tokens are used up
 * by this check, so it runs only once the fields are known to be good.
 * @param token The token the widget gave the form.
 * @param request The visitor's address and the site's host name.
 * @param setup The secret and the network.
 * @returns True when Turnstile accepts the token for this site and this form.
 */
async function passedTurnstile(
  token: string,
  request: CorrectionRequest,
  setup: CorrectionSetup,
): Promise<boolean> {
  if (token === "" || token.length > MAX_TOKEN_LENGTH) {
    return false;
  }
  const form = new URLSearchParams({
    idempotency_key: crypto.randomUUID(),
    response: token,
    secret: await setup.turnstileSecret(),
  });
  if (request.ip !== "") {
    form.set("remoteip", request.ip);
  }
  const answer = await setup.send(SITEVERIFY, {
    body: form.toString(),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    method: "POST",
  });
  if (!answer.ok) {
    /* An outage, not a refusal: the visitor is told it was not sent, not to solve it again. */
    throw new Error(`Turnstile answered ${String(answer.status)}`);
  }
  const outcome: unknown = await answer.json();
  return acceptedHere(outcome, request.hostname);
}

/**
 * Why a request cannot be a correction from this site's form, as a status, or 0 when it can.
 * @param request The request.
 * @returns The status to refuse it with, or 0.
 */
function refusal(request: CorrectionRequest): number {
  if (request.tooLarge) {
    return TOO_LARGE;
  }
  if (!request.contentType.toLowerCase().startsWith("application/json")) {
    return UNSUPPORTED_TYPE;
  }
  return request.origin !== "" && request.origin !== request.siteOrigin ? FORBIDDEN : 0;
}

/**
 * Reads the request body as JSON.
 * @param text The body text.
 * @returns The parsed body, or "unreadable" when it is not JSON.
 */
function readJson(text: string): { readonly body: unknown } | "unreadable" {
  try {
    const body: unknown = JSON.parse(text);
    return { body };
  } catch {
    return "unreadable";
  }
}

/**
 * The Turnstile token from the posted body, or empty text.
 * @param body The posted body.
 * @returns The token.
 */
function tokenOf(body: unknown): string {
  if (typeof body !== "object" || body === null) {
    return "";
  }
  const token: unknown = Reflect.get(body, TOKEN_FIELD);
  return typeof token === "string" ? token : "";
}

/**
 * Emails a checked correction through Resend.
 * @param correction The checked correction.
 * @param setup The key, the addresses and the network.
 * @returns True when Resend accepted it.
 */
async function sendCorrection(correction: Correction, setup: CorrectionSetup): Promise<boolean> {
  const email = correctionEmail(correction);
  const sent = await setup.send(RESEND, {
    body: JSON.stringify({
      from: setup.from,
      subject: email.subject,
      text: email.text,
      to: [setup.to],
    }),
    headers: {
      Authorization: `Bearer ${await setup.resendKey()}`,
      "Content-Type": "application/json",
    },
    method: "POST",
  });
  if (!sent.ok) {
    logError("Resend refused a correction", sent.status);
  }
  return sent.ok;
}

/**
 * Whether a correction is about something the site shows: a general one always is; a map
 * location must be a diplomatic mission in the public data. Checked after the spam check, so
 * only a person's post reaches the database.
 * @param correction The checked correction.
 * @param setup The data.
 * @returns True when it may be sent.
 */
async function aboutShownMission(correction: Correction, setup: CorrectionSetup): Promise<boolean> {
  if (correction.topic !== "map-location") {
    return true;
  }
  const shown = await setup.showsMission(correction);
  return shown;
}

/**
 * Checks the spam token and that a map location is one the site shows, then emails the
 * checked correction.
 * @param checked The checked correction and the Turnstile token posted with it.
 * @param request The request, for Turnstile's checks.
 * @param setup The secrets, the addresses and the network.
 * @returns The response.
 */
async function verifyAndSend(
  checked: Readonly<{ correction: Correction; token: string }>,
  request: CorrectionRequest,
  setup: CorrectionSetup,
): Promise<Response> {
  const { correction, token } = checked;
  try {
    if (!(await passedTurnstile(token, request, setup))) {
      return reply({ error: REFUSALS.unverified }, FORBIDDEN);
    }
    if (!(await aboutShownMission(correction, setup))) {
      return reply({ error: REFUSALS.unknownMission }, CONFLICT);
    }
    return (await sendCorrection(correction, setup))
      ? reply({ ok: true }, OK)
      : reply({ error: "Not sent" }, BAD_GATEWAY);
  } catch (error) {
    logError("A correction could not be sent", error);
    return reply({ error: "Not sent" }, BAD_GATEWAY);
  }
}

/**
 * Whether the visitor is within the rate limit, counted per visitor network (visitorKey). Only
 * posts that would go on to spend a Turnstile check, a database read and an email are counted,
 * so posts refused for free (from another site, unreadable, a field to fix) never use up a
 * shared office address's allowance. If the limit cannot be read, the post goes through and the
 * failure is logged: Turnstile still guards the form, and a broken limiter must not close it.
 * @param request The request, for the visitor's address.
 * @param setup The rate limit.
 * @returns True when the post may go on.
 */
async function withinLimit(request: CorrectionRequest, setup: CorrectionSetup): Promise<boolean> {
  try {
    const within = await setup.withinLimit(visitorKey(request.ip));
    return within;
  } catch (error) {
    logError("The corrections rate limit could not be read", error);
    return true;
  }
}

/**
 * Answers `POST /api/corrections`. It refuses other methods, oversized bodies, bodies that are
 * not JSON and posts from other sites; then checks the fields (naming the one to fix); then
 * refuses visitors over the rate limit; and only then spends the Turnstile token, checks that a
 * map location is one the site shows, and emails the correction. The visitor learns only
 * whether it was sent, never why a service failed.
 * @param request The request.
 * @param setup The secrets, the addresses and the network.
 * @returns The response.
 */
async function answerCorrection(
  request: CorrectionRequest,
  setup: CorrectionSetup,
): Promise<Response> {
  if (request.method !== "POST") {
    return reply({ error: "Method not allowed" }, METHOD_NOT_ALLOWED, { Allow: "POST" });
  }
  const refused = refusal(request);
  if (refused !== 0) {
    return reply({ error: "Refused" }, refused);
  }
  const read = readJson(request.body);
  if (read === "unreadable") {
    return reply({ error: "Unreadable correction" }, BAD_REQUEST);
  }
  const parsed = parseCorrection(read.body);
  if (!parsed.ok) {
    return reply({ error: parsed.problem, field: parsed.field }, BAD_REQUEST);
  }
  if (!(await withinLimit(request, setup))) {
    return reply({ error: REFUSALS.tooMany }, TOO_MANY, { "Retry-After": RETRY_AFTER_SECONDS });
  }
  const answered = await verifyAndSend(
    { correction: parsed.correction, token: tokenOf(read.body) },
    request,
    setup,
  );
  return answered;
}

export { answerCorrection };
