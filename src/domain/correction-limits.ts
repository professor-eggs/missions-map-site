import type { CorrectionField } from "./correction.ts";

/**
 * The longest text each field of a correction takes, in characters. The form's fields stop at
 * these lengths and the Worker refuses anything longer, so both read them from here.
 */
const CORRECTION_LIMITS: Readonly<Record<CorrectionField, number>> = {
  evidence: 500,
  message: 4000,
  name: 200,
};

export { CORRECTION_LIMITS };
