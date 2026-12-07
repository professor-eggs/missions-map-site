/** A result that failed: every problem found, so one run reports all of them. */
interface Problems {
  readonly ok: false;
  readonly problems: readonly string[];
}

export type { Problems };
