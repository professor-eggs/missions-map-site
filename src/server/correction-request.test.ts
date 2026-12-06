import { describe, expect, it } from "vitest";

import { correctionRequest } from "./correction-request.ts";

/**
 * A POST whose body breaks off part way, as when the visitor's connection drops.
 * @returns The request.
 */
function brokenPost(): Request {
  const body = new ReadableStream<Uint8Array>({
    pull(controller): void {
      controller.error(new Error("connection lost"));
    },
  });
  const request = new Request("https://example.org/api/corrections", {
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  // A Request built with a streamed body needs options the Workers types lack; give it one after.
  Object.defineProperty(request, "body", { value: body });
  return request;
}

describe("correctionRequest", () => {
  it("reads a body that breaks off as empty text, for the endpoint to refuse", async () => {
    expect.hasAssertions();
    await expect(correctionRequest(brokenPost)).resolves.toMatchObject({
      body: "",
      tooLarge: false,
    });
  });
});
