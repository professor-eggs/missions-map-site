import { describe, expect, it, vi } from "vitest";

import { answer } from "./answer.ts";

/** The database the API reads, as `answer` takes it. */
type Database = Parameters<typeof answer> extends [string, string, infer Db] ? Db : never;

const NOT_FOUND = 404;
const METHOD_NOT_ALLOWED = 405;
const SERVER_ERROR = 500;

/** A database whose every query returns no rows: the atlas it makes cannot be dated. */
const EMPTY_DB: Database = {
  prepare: () => ({ all: async () => ({ results: await Promise.resolve([]) }) }),
};

/** A database that is down. */
const BROKEN_DB: Database = {
  prepare: () => ({
    all: async (): Promise<{ readonly results: readonly unknown[] }> => {
      await Promise.resolve();
      throw new Error("D1 is unavailable");
    },
  }),
};

describe("answer", () => {
  it("answers the health check", async () => {
    expect.hasAssertions();
    const response = await answer("GET", "/api/health", EMPTY_DB);
    await expect(response.json()).resolves.toStrictEqual({ ok: true });
  });

  it("refuses to write, naming the methods it allows", async () => {
    expect.hasAssertions();
    const response = await answer("POST", "/api/atlas", EMPTY_DB);
    expect([response.status, response.headers.get("Allow")]).toStrictEqual([
      METHOD_NOT_ALLOWED,
      "GET, HEAD",
    ]);
  });

  it("marks every error uncacheable and every answer unsniffable", async () => {
    expect.hasAssertions();
    const response = await answer("GET", "/api/nothing", EMPTY_DB);
    expect([
      response.headers.get("Cache-Control"),
      response.headers.get("X-Content-Type-Options"),
    ]).toStrictEqual(["no-store", "nosniff"]);
  });

  it("answers an unknown path with 404", async () => {
    expect.hasAssertions();
    const response = await answer("GET", "/api/nothing", EMPTY_DB);
    expect(response.status).toBe(NOT_FOUND);
  });

  it("hides data problems from the visitor and logs them", async () => {
    expect.hasAssertions();
    const log = vi.spyOn(console, "error").mockReturnValue();
    const response = await answer("GET", "/api/atlas", EMPTY_DB);
    expect([response.status, await response.json()]).toStrictEqual([
      SERVER_ERROR,
      { error: "Data unavailable" },
    ]);
    expect(log).toHaveBeenCalledWith("The atlas did not validate", [
      "No displayed mission has a verification date",
    ]);
    log.mockRestore();
  });

  it("answers 500, not a crash, when the database is down", async () => {
    expect.hasAssertions();
    const log = vi.spyOn(console, "error").mockReturnValue();
    const response = await answer("GET", "/api/atlas", BROKEN_DB);
    expect(response.status).toBe(SERVER_ERROR);
    log.mockRestore();
  });
});
