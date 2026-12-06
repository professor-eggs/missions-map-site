import { describe, expect, it } from "vitest";

import { HUMAN, MAP_POST, OUTAGE, POST, setupWith } from "./corrections.fixture.ts";
import { answerCorrection } from "./corrections.ts";

const OK = 200;
const CONFLICT = 409;
const TOO_MANY = 429;
const BAD_GATEWAY = 502;

describe("answerCorrection and the public data", () => {
  it("sends a map location the site shows, having looked it up", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, turnstile: HUMAN });
    const response = await answerCorrection(MAP_POST, setup);
    expect([response.status, calls.emails.length, calls.looked]).toStrictEqual([
      OK,
      1,
      [expect.objectContaining({ cityId: "us-new-york", sourceId: "BLZ" })],
    ]);
  });

  it("refuses a map location the site does not show, and sends nothing", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, shown: false, turnstile: HUMAN });
    const response = await answerCorrection(MAP_POST, setup);
    expect([response.status, calls.emails.length]).toStrictEqual([CONFLICT, 0]);
    await expect(response.json()).resolves.toStrictEqual({ error: "Unknown mission" });
  });

  it("looks nothing up for a general correction or before the spam check passes", async () => {
    expect.hasAssertions();
    const general = setupWith({ resend: OK, turnstile: HUMAN });
    const bot = setupWith({ resend: OK, turnstile: { ...HUMAN, success: false } });
    await answerCorrection(POST, general.setup);
    await answerCorrection(MAP_POST, bot.setup);
    expect([general.calls.looked, bot.calls.looked]).toStrictEqual([[], []]);
  });

  it("says only that it was not sent when the data cannot be read", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, shown: OUTAGE, turnstile: HUMAN });
    const response = await answerCorrection(MAP_POST, setup);
    expect([response.status, calls.emails.length]).toStrictEqual([BAD_GATEWAY, 0]);
  });
});

describe("answerCorrection refusal reasons", () => {
  it("tells a failed spam check apart from a post from another site", async () => {
    expect.hasAssertions();
    const refused = setupWith({ resend: OK, turnstile: { ...HUMAN, success: false } });
    const elsewhere = setupWith({ resend: OK, turnstile: HUMAN });
    const answers = await Promise.all([
      answerCorrection(POST, refused.setup),
      answerCorrection({ ...POST, origin: "https://elsewhere.example" }, elsewhere.setup),
    ]);
    const bodies = await Promise.all(
      answers.map(async (answer): Promise<unknown> => {
        const body: unknown = await answer.json();
        return body;
      }),
    );
    expect(bodies).toStrictEqual([{ error: "Verification failed" }, { error: "Refused" }]);
  });
});

describe("answerCorrection and the rate limit", () => {
  it("refuses a visitor over the limit before Turnstile, and says when to retry", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, turnstile: HUMAN, within: false });
    const response = await answerCorrection(POST, setup);
    expect([
      response.status,
      response.headers.get("Retry-After"),
      calls.urls,
      calls.limited,
    ]).toStrictEqual([TOO_MANY, "60", [], ["203.0.113.9"]]);
    await expect(response.json()).resolves.toStrictEqual({ error: "Too many corrections" });
  });

  it("counts only posts that would spend a check: never other methods, sites or bad fields", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, turnstile: HUMAN });
    await answerCorrection({ ...POST, method: "GET" }, setup);
    await answerCorrection({ ...POST, origin: "https://elsewhere.example" }, setup);
    await answerCorrection({ ...POST, contentType: "text/plain" }, setup);
    await answerCorrection({ ...POST, body: JSON.stringify({ message: "" }) }, setup);
    await answerCorrection({ ...POST, ip: "2001:db8::7" }, setup);
    expect(calls.limited).toStrictEqual(["2001:db8:0:0::/64"]);
  });

  it("lets a post through when the limit cannot be read", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, turnstile: HUMAN, within: OUTAGE });
    const response = await answerCorrection(POST, setup);
    expect([response.status, calls.emails.length]).toStrictEqual([OK, 1]);
  });
});
