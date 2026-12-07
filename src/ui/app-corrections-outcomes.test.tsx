import { describe, expect, it, vi } from "vitest";

import { showAt } from "@/ui/app.fixture.tsx";
import {
  answerSent,
  fillAndSend,
  formOf,
  postedBody,
  statusOf,
  stubTurnstile,
  type,
} from "@/ui/corrections-form.fixture.ts";
import { EN } from "@/ui/i18n/en.ts";

/** A correction, then a second one from the same form. */
const SENDS = 2;

/**
 * A Worker that took the post for one from another site.
 * @returns The answer.
 */
async function answerOtherSite(): Promise<Response> {
  await Promise.resolve();
  return Response.json({ error: "Refused" }, { status: 403 });
}

/**
 * A Worker that counted too many sends from this visitor.
 * @returns The answer.
 */
async function answerTooMany(): Promise<Response> {
  await Promise.resolve();
  return Response.json({ error: "Too many corrections" }, { status: 429 });
}

/**
 * A Worker that no longer shows the map location the form is about.
 * @returns The answer.
 */
async function answerUnknownMission(): Promise<Response> {
  await Promise.resolve();
  return Response.json({ error: "Unknown mission" }, { status: 409 });
}

describe("corrections form refusals in their own words", () => {
  it("reads a post refused as from another site as not sent, not as a failed spam check", async () => {
    expect.hasAssertions();
    stubTurnstile();
    const { cleanup, host } = showAt("/corrections");
    vi.stubGlobal("fetch", vi.fn<typeof fetch>(answerOtherSite));
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.failed);
    });
    cleanup();
  });

  it("asks the visitor to wait when too many corrections were sent", async () => {
    expect.hasAssertions();
    stubTurnstile();
    const { cleanup, host } = showAt("/corrections");
    vi.stubGlobal("fetch", vi.fn<typeof fetch>(answerTooMany));
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.tooMany);
    });
    cleanup();
  });

  it("says when the map location is no longer on the map", async () => {
    expect.hasAssertions();
    stubTurnstile();
    const { cleanup, host } = showAt(
      "/corrections?city=us-new-york&source=blz&suggest=map-location&type=permanent_mission",
    );
    vi.stubGlobal("fetch", vi.fn<typeof fetch>(answerUnknownMission));
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.stale);
    });
    cleanup();
  });
});

describe("corrections form after a send", () => {
  it("empties the fields and sends a second correction without a reload", async () => {
    expect.hasAssertions();
    stubTurnstile();
    const { cleanup, host } = showAt("/corrections");
    const post = vi.fn<typeof fetch>(answerSent);
    vi.stubGlobal("fetch", post);
    await formOf(() => host);
    type(() => host, "correction-name", "A. Reader");
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.sent);
    });
    expect([
      host.querySelector<HTMLTextAreaElement>("#correction-message")?.value,
      host.querySelector<HTMLInputElement>("#correction-name")?.value,
      host.querySelector(".form-actions button")?.getAttribute("aria-disabled"),
    ]).toStrictEqual(["", "", "false"]);
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(post).toHaveBeenCalledTimes(SENDS);
    });
    // The second post carries only what was typed for it: the name was cleared with the form.
    expect(postedBody(post.mock.calls[1]?.[1]?.body)).toMatchObject({
      message: "The mission moved.",
      name: "",
      turnstileToken: "second-token",
    });
    cleanup();
  });
});

describe("corrections form when more is typed during a send", () => {
  it("keeps text typed after Send instead of emptying it", async () => {
    expect.hasAssertions();
    stubTurnstile();
    const { cleanup, host } = showAt("/corrections");
    const answered: (() => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async () => {
        const held = Promise.withResolvers<boolean>();
        answered.push(() => {
          held.resolve(true);
        });
        await held.promise;
        return Response.json({ ok: true });
      }),
    );
    await fillAndSend(() => host);
    type(() => host, "correction-message", "The mission moved, and here is more.");
    await vi.waitFor(() => {
      expect(answered).toHaveLength(1);
    });
    answered[0]?.();
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.sent);
    });
    expect(host.querySelector<HTMLTextAreaElement>("#correction-message")?.value).toBe(
      "The mission moved, and here is more.",
    );
    cleanup();
  });
});

describe("corrections form when the spam check fails", () => {
  it("says the form cannot send after a check error, and recovers when a check passes", async () => {
    expect.hasAssertions();
    const passes: ((token: string) => void)[] = [];
    vi.stubGlobal("turnstile", {
      remove: vi.fn<(widget: string) => void>(),
      render: (
        _place: string,
        options: Readonly<{ callback: (token: string) => void; "error-callback": () => void }>,
      ): string => {
        passes.push(options.callback);
        options["error-callback"]();
        return "widget-1";
      },
      reset: vi.fn<(widget: string) => void>(),
    });
    const { cleanup, host } = showAt("/corrections");
    await vi.waitFor(() => {
      expect(host.querySelector(".form-unavailable")?.textContent).toBe(
        EN.correctionForm.spamCheckUnavailable,
      );
    });
    passes.at(-1)?.("late-token");
    await vi.waitFor(() => {
      expect(host.querySelector(".form-unavailable")?.textContent).toBe("");
    });
    cleanup();
  });
});
