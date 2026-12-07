import { describe, expect, it } from "vitest";

import { readCapped } from "./read-capped.ts";

const CAP = 8;

/**
 * A body stream of the given text.
 * @param text The text.
 * @returns A getter for the stream.
 */
function bodyOf(text: string): () => ReadableStream<Uint8Array> {
  return () => new Response(text).body ?? new ReadableStream<Uint8Array>();
}

/**
 * The body of a GET request, which has none.
 * @returns No stream.
 */
function noBody(): ReadableStream<Uint8Array> | null {
  return new Request("https://example.org/").body;
}

describe("readCapped", () => {
  it("reads a body within the cap", async () => {
    expect.hasAssertions();
    await expect(readCapped({ body: bodyOf('{"a":1}'), length: "" }, CAP)).resolves.toStrictEqual({
      text: '{"a":1}',
      tooLarge: false,
    });
  });

  it("refuses a body whose length is too large, or that streams past the cap", async () => {
    expect.hasAssertions();
    const long = "x".repeat(CAP + 1);
    const results = await Promise.all([
      readCapped({ body: bodyOf("{}"), length: "100000000" }, CAP),
      readCapped({ body: bodyOf(long), length: "" }, CAP),
      readCapped({ body: bodyOf("{}"), length: "not a number" }, CAP),
    ]);
    expect(results).toStrictEqual([{ tooLarge: true }, { tooLarge: true }, { tooLarge: true }]);
  });

  it("reads no body as empty text", async () => {
    expect.hasAssertions();
    await expect(readCapped({ body: noBody, length: "" }, CAP)).resolves.toStrictEqual({
      text: "",
      tooLarge: false,
    });
  });
});
