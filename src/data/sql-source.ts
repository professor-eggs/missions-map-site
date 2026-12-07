/**
 * The little the data layer needs from a database: run a query and get its rows. Cloudflare's
 * D1Database fits it, and tests pass an in-memory stand-in.
 */
interface SqlSource {
  readonly prepare: (sql: string) => {
    readonly all: () => Promise<{ readonly results: readonly unknown[] }>;
  };
}

export type { SqlSource };
