/**
 * Reads typed fields from one database row, recording a problem for every field that is
 * missing or of the wrong type instead of trusting the row's shape.
 */
interface RowFields {
  /** A required text field; empty text, and a problem, when it is not non-empty text. */
  readonly text: (key: string) => string;
  /** An optional text field; empty text when NULL or empty, and a problem when not text. */
  readonly optionalText: (key: string) => string;
  /** A required number; NaN, and a problem, when it is not a finite number. */
  readonly number: (key: string) => number;
  /** An optional number; NaN when NULL, and a problem when present but not a finite number. */
  readonly optionalNumber: (key: string) => number;
}

export type { RowFields };
