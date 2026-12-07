import { createMemo, createSignal, isPending } from "solid-js";

import { CORRECTION_FIELDS, CORRECTIONS_PATH, REFUSALS } from "@/domain/correction-contract.ts";
import type { CorrectionField } from "@/domain/correction.ts";
import type { CorrectionPost, SendResult, SendState } from "@/ui/send-result.ts";

const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const CONFLICT = 409;
const TOO_MANY = 429;
const FAILED: SendResult = { field: "", state: "failed" };
/** The refusals the form words on their own: the status, the Worker's error text, the state. */
const WORDED: readonly (readonly [number, string, SendState])[] = [
  [FORBIDDEN, REFUSALS.unverified, "unverified"],
  [CONFLICT, REFUSALS.unknownMission, "stale"],
  [TOO_MANY, REFUSALS.tooMany, "tooMany"],
];

/**
 * The field a refusal names, if it names one the form has.
 * @param body The refusal's parsed body.
 * @returns The field, or empty.
 */
function fieldOf(body: unknown): CorrectionField | "" {
  if (typeof body !== "object" || body === null || !("field" in body)) {
    return "";
  }
  const { field } = body;
  return CORRECTION_FIELDS.find((known) => known === field) ?? "";
}

/**
 * The refusal's `error` text, or empty.
 * @param body The refusal's parsed body.
 * @returns The text.
 */
function errorOf(body: unknown): string {
  if (typeof body !== "object" || body === null || !("error" in body)) {
    return "";
  }
  const { error } = body;
  return typeof error === "string" ? error : "";
}

/**
 * Where a refused send ended, from the Worker's status and answer. Only a refusal that says why
 * in words the form knows gets its own message; any other (a post the Worker took as coming
 * from another site, say) reads as not sent.
 * @param status The HTTP status.
 * @param body The parsed answer.
 * @returns The result.
 */
function refusalOf(status: number, body: unknown): SendResult {
  const error = errorOf(body);
  const worded = WORDED.find(([known, text]) => known === status && text === error);
  if (worded) {
    return { field: "", state: worded[2] };
  }
  const field = status === BAD_REQUEST ? fieldOf(body) : "";
  return field === "" ? FAILED : { field, state: "invalid" };
}

/**
 * Where a send ended, from the Worker's answer.
 * @param response The answer.
 * @returns The result.
 */
async function resultOf(response: Readonly<Response>): Promise<SendResult> {
  if (response.ok) {
    return { field: "", state: "sent" };
  }
  const body: unknown = await response.json();
  return refusalOf(response.status, body);
}

/**
 * Posts one correction to the Worker.
 * @param correction What to send.
 * @returns Where the send ended.
 */
async function postCorrection(correction: CorrectionPost): Promise<SendResult> {
  try {
    const response = await fetch(CORRECTIONS_PATH, {
      body: JSON.stringify(correction),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });
    const result = await resultOf(response);
    return result;
  } catch {
    return FAILED;
  }
}

/**
 * Posts corrections to the Worker and keeps where the last one stands. Sending sets the post,
 * and the result is an async memo over it, so it reads as pending while the request is in
 * flight. (A submit handler cannot await a promise without leaving it floating; the memo owns it
 * instead, and each new post object starts exactly one request.)
 * @returns The result, whether a send is in flight, how many sends began, and the send.
 */
function useCorrectionSender(): {
  readonly result: () => SendResult;
  readonly pending: () => boolean;
  readonly sends: () => number;
  readonly send: (correction: CorrectionPost) => void;
} {
  const [post, setPost] = createSignal<CorrectionPost | "none">("none");
  const [sends, setSends] = createSignal(0);
  const result = createMemo<SendResult>((): SendResult | Promise<SendResult> => {
    const current = post();
    return current === "none" ? { field: "", state: "idle" } : postCorrection(current);
  });
  return {
    pending: () => isPending(result),
    result,
    send: (correction): void => {
      setPost(() => correction);
      setSends((count) => count + 1);
    },
    sends,
  };
}

export { useCorrectionSender };
