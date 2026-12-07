/** A body read in full, or a body that passed the cap and was not read further. */
type CappedBody = { readonly tooLarge: false; readonly text: string } | { readonly tooLarge: true };

const TOO_LARGE: CappedBody = { tooLarge: true };

/** A stream's reader, as the two calls this module makes. */
interface Reader {
  readonly read: () => Promise<ReadableStreamReadResult<Uint8Array>>;
  readonly cancel: () => Promise<void>;
}

/**
 * Reads the rest of a stream, stopping as soon as it passes the cap.
 * @param reader The stream's reader.
 * @param read The chunks read so far and their size in bytes.
 * @param cap The most bytes to read.
 * @returns The chunks, or "too-large" when the stream passed the cap.
 */
async function readUpTo(
  reader: Reader,
  read: Readonly<{ chunks: readonly Readonly<Uint8Array>[]; bytes: number }>,
  cap: number,
): Promise<readonly Readonly<Uint8Array>[] | "too-large"> {
  const { done, value } = await reader.read();
  if (done) {
    return read.chunks;
  }
  const bytes = read.bytes + value.byteLength;
  if (bytes > cap) {
    await reader.cancel();
    return "too-large";
  }
  return readUpTo(reader, { bytes, chunks: [...read.chunks, value] }, cap);
}

/**
 * A request body as text, refused unread when its Content-Length says it is too large and
 * refused part-read when it streams past the cap, so a huge body never fills the Worker's
 * memory.
 * @param request The request's Content-Length (empty when absent) and its body stream.
 * @param cap The most bytes the body may hold.
 * @returns The text, or that it was too large.
 */
async function readCapped(
  request: Readonly<{ length: string; body: () => ReadableStream<Uint8Array> | null }>,
  cap: number,
): Promise<CappedBody> {
  if (request.length !== "" && !(Number(request.length) <= cap)) {
    return TOO_LARGE;
  }
  const stream = request.body();
  if (!stream) {
    return { text: "", tooLarge: false };
  }
  const streamReader = stream.getReader();
  const chunks = await readUpTo(
    {
      cancel: async (): Promise<void> => {
        await streamReader.cancel();
      },
      read: async (): Promise<ReadableStreamReadResult<Uint8Array>> => {
        const result = await streamReader.read();
        return result;
      },
    },
    { bytes: 0, chunks: [] },
    cap,
  );
  if (chunks === "too-large") {
    return TOO_LARGE;
  }
  return { text: await new Blob([...chunks]).text(), tooLarge: false };
}

export { readCapped };
