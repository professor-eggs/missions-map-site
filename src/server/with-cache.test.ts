import { describe, expect, it } from "vitest";

import type { ResponseCache } from "./response-cache.ts";
import { withCache } from "./with-cache.ts";

const OK = 200;
/** Two health checks and two writes, none of them cached. */
const HEALTH_AND_POSTS = 4;
const SERVER_ERROR = 500;
const SITE = "https://example.test";
const ATLAS = `${SITE}/api/atlas`;

/** An in-memory cache that counts how often the answer had to be made. */
interface Harness {
  /** Sends one read through the cache and returns the status, once the cache is written. */
  readonly send: (read: {
    readonly method: string;
    readonly url: string;
    readonly status?: number;
  }) => Promise<number>;
  /** How often the answer was made rather than served from the cache. */
  readonly made: () => number;
}

/**
 * A fresh in-memory cache.
 * @returns The harness.
 */
function harness(): Harness {
  const store = new Map<string, Response>();
  const pending: Promise<void>[] = [];
  let made = 0;
  const cache: ResponseCache = {
    async match(url: string): Promise<Response | undefined> {
      const hit = await Promise.resolve(store.get(url));
      return hit?.clone();
    },
    async put(url: string, copy: () => Response): Promise<void> {
      store.set(url, await Promise.resolve(copy()));
    },
  };
  return {
    made: (): number => made,
    async send(read): Promise<number> {
      const response = await withCache(
        read,
        {
          cache,
          later: (work) => {
            pending.push(work);
          },
        },
        async () => {
          made += 1;
          return new Response(await Promise.resolve("{}"), { status: read.status ?? OK });
        },
      );
      await Promise.all(pending);
      return response.status;
    },
  };
}

describe("withCache", () => {
  it("answers a second read from the cache", async () => {
    expect.hasAssertions();
    const test = harness();
    await test.send({ method: "GET", url: ATLAS });
    await test.send({ method: "GET", url: ATLAS });
    expect(test.made()).toBe(1);
  });

  it("cannot be bypassed with a query string or HEAD", async () => {
    expect.hasAssertions();
    const test = harness();
    await test.send({ method: "GET", url: ATLAS });
    await test.send({ method: "GET", url: `${ATLAS}?x=1` });
    await test.send({ method: "HEAD", url: ATLAS });
    expect(test.made()).toBe(1);
  });

  it("never keeps a failure", async () => {
    expect.hasAssertions();
    const test = harness();
    await test.send({ method: "GET", status: SERVER_ERROR, url: ATLAS });
    await expect(test.send({ method: "GET", url: ATLAS })).resolves.toBe(OK);
  });

  it("leaves other paths and writes alone", async () => {
    expect.hasAssertions();
    const test = harness();
    await test.send({ method: "GET", url: `${SITE}/api/health` });
    await test.send({ method: "GET", url: `${SITE}/api/health` });
    await test.send({ method: "POST", url: ATLAS });
    await test.send({ method: "POST", url: ATLAS });
    expect(test.made()).toBe(HEALTH_AND_POSTS);
  });
});
