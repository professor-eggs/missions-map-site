/** Collects problems so that one load reports all of them, not only the first. */
interface ProblemLog {
  readonly add: (problem: string) => void;
}

export type { ProblemLog };
