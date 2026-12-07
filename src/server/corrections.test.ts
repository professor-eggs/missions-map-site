import { describe, expect, it } from "vitest";

import { HUMAN, OUTAGE, POST, setupWith } from "./corrections.fixture.ts";
import { answerCorrection } from "./corrections.ts";

const OK = 200;
const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const METHOD_NOT_ALLOWED = 405;
const TOO_LARGE = 413;
const UNSUPPORTED_TYPE = 415;
const BAD_GATEWAY = 502;
const SERVICE_FAILED = 500;

describe("answerCorrection", () => {
  it("checks the fields, then Turnstile, then emails the correction", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, turnstile: HUMAN });
    const response = await answerCorrection(POST, setup);
    expect(response.status).toBe(OK);
    expect(calls.emails).toStrictEqual([
      expect.objectContaining({
        from: "corrections@example.org",
        to: ["inbox@example.org"],
      }),
    ]);
    expect(new URLSearchParams(calls.verified[0]).get("remoteip")).toBe("203.0.113.9");
  });

  it("names the field to fix without spending the Turnstile token", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, turnstile: HUMAN });
    const response = await answerCorrection(
      { ...POST, body: JSON.stringify({ message: "x", name: "<b>", turnstileToken: "t" }) },
      setup,
    );
    expect(response.status).toBe(BAD_REQUEST);
    await expect(response.json()).resolves.toStrictEqual({
      error: "name is not valid",
      field: "name",
    });
    expect(calls.urls).toStrictEqual([]);
  });
});

describe("answerCorrection and Turnstile", () => {
  it("sends nothing when Turnstile refuses, or accepts for another host or form", async () => {
    expect.hasAssertions();
    const answers = [
      { ...HUMAN, success: false },
      { ...HUMAN, hostname: "elsewhere.example" },
      { ...HUMAN, action: "login" },
    ];
    const results = await Promise.all(
      answers.map(async (turnstile) => {
        const { calls, setup } = setupWith({ resend: OK, turnstile });
        const response = await answerCorrection(POST, setup);
        return [response.status, calls.emails.length];
      }),
    );
    expect(results).toStrictEqual([
      [FORBIDDEN, 0],
      [FORBIDDEN, 0],
      [FORBIDDEN, 0],
    ]);
  });

  it("refuses a missing token without asking Turnstile", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, turnstile: HUMAN });
    const response = await answerCorrection(
      { ...POST, body: JSON.stringify({ message: "x" }) },
      setup,
    );
    expect([response.status, calls.urls.length]).toStrictEqual([FORBIDDEN, 0]);
  });
});

describe("answerCorrection refusals", () => {
  it("refuses other methods, oversized bodies, other types, other sites and bad JSON", async () => {
    expect.hasAssertions();
    const { calls, setup } = setupWith({ resend: OK, turnstile: HUMAN });
    const responses = await Promise.all([
      answerCorrection({ ...POST, method: "GET" }, setup),
      answerCorrection({ ...POST, body: "", tooLarge: true }, setup),
      answerCorrection({ ...POST, contentType: "text/plain" }, setup),
      answerCorrection({ ...POST, origin: "https://elsewhere.example" }, setup),
      answerCorrection({ ...POST, body: "{" }, setup),
    ]);
    expect(responses.map((response) => response.status)).toStrictEqual([
      METHOD_NOT_ALLOWED,
      TOO_LARGE,
      UNSUPPORTED_TYPE,
      FORBIDDEN,
      BAD_REQUEST,
    ]);
    expect(responses[0].headers.get("Cache-Control")).toBe("no-store");
    expect(calls.urls).toStrictEqual([]);
  });

  it("says only that it was not sent when Resend or Turnstile fails", async () => {
    expect.hasAssertions();
    const failing = setupWith({ resend: SERVICE_FAILED, turnstile: HUMAN });
    const garbled = setupWith({ resend: OK, turnstile: "not an object" });
    const down = setupWith({ resend: OK, turnstile: OUTAGE });
    const responses = await Promise.all([
      answerCorrection(POST, failing.setup),
      answerCorrection(POST, garbled.setup),
      answerCorrection(POST, down.setup),
    ]);
    expect(responses.map((response) => response.status)).toStrictEqual([
      BAD_GATEWAY,
      FORBIDDEN,
      BAD_GATEWAY,
    ]);
    await expect(responses[0].json()).resolves.toStrictEqual({ error: "Not sent" });
  });
});
