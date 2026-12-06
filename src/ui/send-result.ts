import type { TOKEN_FIELD } from "@/domain/correction-contract.ts";
import type { Correction, CorrectionField } from "@/domain/correction.ts";

/**
 * Where the last send ended: none yet, sent, a field the visitor can fix, a spam check that did
 * not pass, a map location the site no longer shows, too many sends in a short time, or a
 * failure the visitor cannot fix from the form.
 */
type SendState = "idle" | "sent" | "invalid" | "unverified" | "stale" | "tooMany" | "failed";

/** Where a send ended, and the field to fix when it was refused for one. */
interface SendResult {
  readonly state: SendState;
  /** The field the Worker named, or empty. */
  readonly field: CorrectionField | "";
}

/** What the form posts: the correction and the spam check's token. */
type CorrectionPost = Correction & Readonly<Record<typeof TOKEN_FIELD, string>>;

export type { CorrectionPost, SendResult, SendState };
