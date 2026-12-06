import { flush } from "solid-js";
import { expect, vi } from "vitest";

/**
 * Types into a field of the form, as a visitor would.
 * @param host The rendered app, as a getter.
 * @param id The field's id.
 * @param value What to type.
 */
function type(host: () => HTMLElement, id: string, value: string): void {
  const field = host().querySelector<HTMLInputElement | HTMLTextAreaElement>(`[id="${id}"]`);
  if (field) {
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

/**
 * Waits for the corrections page's form.
 * @param host The rendered app, as a getter.
 * @returns The form.
 */
async function formOf(host: () => HTMLElement): Promise<HTMLFormElement | null> {
  const found = await vi.waitFor(() => {
    const form = host().querySelector<HTMLFormElement>("form.correction-form");
    expect(form).not.toBeNull();
    return form;
  });
  return found;
}

/**
 * The Worker's answer to a correction it sent.
 * @returns The answer.
 */
async function answerSent(): Promise<Response> {
  await Promise.resolve();
  return Response.json({ ok: true });
}

/**
 * Stands in for Turnstile's script: the check passes at once with a token.
 * @returns The stand-in's reset, to see the check start again, and the render calls, to see
 * where each widget was drawn.
 */
function stubTurnstile(): Readonly<{
  reset: ReturnType<typeof vi.fn<(widget: string) => void>>;
  render: ReturnType<typeof vi.fn<(place: string) => string>>;
}> {
  const callbacks: ((token: string) => void)[] = [];
  // Like Turnstile, a reset check passes again a moment later, with a new token.
  const reset = vi.fn<(widget: string) => void>(() => {
    queueMicrotask(() => {
      callbacks.at(-1)?.("second-token");
    });
  });
  const render = vi.fn<(place: string) => string>();
  vi.stubGlobal("turnstile", {
    remove: vi.fn<(widget: string) => void>(),
    render: (place: string, options: Readonly<{ callback: (token: string) => void }>): string => {
      render(place);
      callbacks.push(options.callback);
      options.callback("test-token");
      return "widget-1";
    },
    reset,
  });
  return { render, reset };
}

/**
 * Fills in the required fields and presses Send.
 * @param host The rendered app, as a getter.
 */
async function fillAndSend(host: () => HTMLElement): Promise<void> {
  const form = await formOf(host);
  type(host, "correction-message", "The mission moved.");
  // Typing and sending are separate events in a browser; let the typed values land first.
  flush();
  form?.requestSubmit();
}

/**
 * The status line's text.
 * @param host The rendered app, as a getter.
 * @returns The text.
 */
function statusOf(host: () => HTMLElement): string {
  return host().querySelector(".form-status")?.textContent ?? "";
}

/**
 * The JSON a request posted.
 * @param text The request's body.
 * @returns The parsed body, or an empty object when it posted no text.
 */
function postedBody(text: unknown): unknown {
  return JSON.parse(typeof text === "string" ? text : "{}");
}

export { answerSent, fillAndSend, formOf, postedBody, statusOf, stubTurnstile, type };
