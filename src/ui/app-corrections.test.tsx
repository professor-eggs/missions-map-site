import { describe, expect, it, vi } from "vitest";

import { CORRECTION_LIMITS } from "@/domain/correction-limits.ts";
import { showAt } from "@/ui/app.fixture.tsx";
import {
  answerSent,
  fillAndSend,
  formOf,
  postedBody,
  statusOf,
  stubTurnstile,
} from "@/ui/corrections-form.fixture.ts";
import { EN } from "@/ui/i18n/en.ts";

/**
 * A Worker that refuses the source link field.
 * @returns The answer.
 */
async function answerBadEvidence(): Promise<Response> {
  await Promise.resolve();
  return Response.json(
    { error: "evidence is not a web address", field: "evidence" },
    { status: 400 },
  );
}

/**
 * A Worker whose mail service failed.
 * @returns The answer.
 */
async function answerFailed(): Promise<Response> {
  await Promise.resolve();
  return Response.json({ error: "Not sent" }, { status: 502 });
}

describe("corrections form", () => {
  it("names the map location it was opened for, from the data", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAt(
      "/corrections?city=us-new-york&source=blz&suggest=map-location&type=permanent_mission",
    );
    await formOf(() => host);
    expect(host.querySelector(".form-topic")?.textContent).toBe(
      EN.correctionForm.mapLocationTopic("Belize", "New York", ""),
    );
    cleanup();
  });

  it("posts what was typed with the map location, and says it was sent", async () => {
    expect.hasAssertions();
    const { reset } = stubTurnstile();
    const { cleanup, host } = showAt(
      "/corrections?city=us-new-york&source=blz&suggest=map-location&type=permanent_mission",
    );
    const post = vi.fn<typeof fetch>(answerSent);
    vi.stubGlobal("fetch", post);
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.sent);
    });
    expect(reset).toHaveBeenCalledWith("widget-1");
    const body = postedBody(post.mock.calls[0]?.[1]?.body);
    expect(body).toMatchObject({
      cityId: "us-new-york",
      message: "The mission moved.",
      missionType: "permanent_mission",
      sourceId: "BLZ",
      topic: "map-location",
      turnstileToken: "test-token",
    });
    cleanup();
  });

  it("is a general correction when the URL names a mission the site does not show", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAt(
      "/corrections?city=ca-toronto&source=jam&suggest=map-location",
    );
    await formOf(() => host);
    expect(host.querySelector(".form-topic")).toBeNull();
    cleanup();
  });
});

describe("corrections form when a send does not go through", () => {
  it("marks the field the Worker refused and moves focus to it", async () => {
    expect.hasAssertions();
    stubTurnstile();
    const { cleanup, host } = showAt("/corrections");
    vi.stubGlobal("fetch", vi.fn<typeof fetch>(answerBadEvidence));
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.invalid);
    });
    const evidence = host.querySelector("#correction-evidence");
    expect([
      evidence?.getAttribute("aria-invalid"),
      evidence?.getAttribute("aria-describedby"),
      host.querySelector("#correction-evidence-error")?.textContent,
      document.activeElement?.id,
      host.querySelector("#correction-message")?.hasAttribute("aria-invalid"),
    ]).toStrictEqual([
      "true",
      "correction-evidence-hint correction-evidence-error",
      EN.correctionForm.fieldErrors.evidence(CORRECTION_LIMITS.evidence),
      "correction-evidence",
      false,
    ]);
    cleanup();
  });

  it("says when it could not be sent, and keeps Send focusable", async () => {
    expect.hasAssertions();
    stubTurnstile();
    const { cleanup, host } = showAt("/corrections");
    vi.stubGlobal("fetch", vi.fn<typeof fetch>(answerFailed));
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.failed);
    });
    expect(host.querySelector(".form-actions button")?.hasAttribute("disabled")).toBe(false);
    cleanup();
  });
});

describe("corrections form before the spam check is done", () => {
  it("asks for the spam check instead of posting without it", async () => {
    expect.hasAssertions();
    const { cleanup, host } = showAt("/corrections");
    const post = vi.fn<typeof fetch>(answerSent);
    vi.stubGlobal("fetch", post);
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.unchecked);
    });
    // The check is not drawn here (no Turnstile script), so focus goes to the status line.
    expect([post.mock.calls.length, document.activeElement?.className]).toStrictEqual([
      0,
      "form-status",
    ]);
    cleanup();
  });
});

describe("corrections form across addresses", () => {
  it("starts a fresh form when the visitor opens the corrections page again", async () => {
    expect.hasAssertions();
    const { render } = stubTurnstile();
    const { cleanup, host } = showAt(
      "/corrections?city=us-new-york&source=blz&suggest=map-location&type=permanent_mission",
    );
    vi.stubGlobal("fetch", vi.fn<typeof fetch>(answerSent));
    await fillAndSend(() => host);
    await vi.waitFor(() => {
      expect(statusOf(() => host)).toBe(EN.correctionForm.sent);
    });
    host.querySelector<HTMLAnchorElement>("footer a[href='/corrections']")?.click();
    await vi.waitFor(() => {
      expect(host.querySelector(".form-topic")).toBeNull();
    });
    expect([
      statusOf(() => host),
      host.querySelector<HTMLTextAreaElement>("#correction-message")?.value,
    ]).toStrictEqual(["", ""]);
    // The new form's check is drawn into the new form, not into the one it replaced.
    const place = String(render.mock.calls.at(-1));
    // One widget per form: the first form's, then the new one's.
    const forms = 2;
    expect([render.mock.calls.length, host.querySelectorAll(`form ${place}`).length]).toStrictEqual(
      [forms, 1],
    );
    cleanup();
  });
});
