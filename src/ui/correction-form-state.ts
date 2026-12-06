import { createEffect, createSignal } from "solid-js";

import { CORRECTION_FIELDS, TOKEN_FIELD } from "@/domain/correction-contract.ts";
import { CORRECTION_LIMITS } from "@/domain/correction-limits.ts";
import type { CorrectionField } from "@/domain/correction.ts";
import { useCorrectionSender } from "@/ui/correction-sender.ts";
import type { FormTopic } from "@/ui/form-topic.ts";
import type { Messages } from "@/ui/i18n/messages.ts";
import type { CorrectionPost, SendResult, SendState } from "@/ui/send-result.ts";
import { WIDGET_ID } from "@/ui/turnstile-widget.tsx";

type FormWords = Messages["correctionForm"];

/** Where the form stands before a send: ready, or Send pressed before the spam check was done. */
type LocalState = "ready" | "unchecked" | "unavailable";

/** The id of the line naming the map location the form is about. */
const TOPIC_ID = "correction-topic";

/**
 * The status line's text.
 * @param state Where the last send ended.
 * @param local Whether Send was pressed without a spam check token, and why.
 * @param words The form's words.
 * @returns The text, or empty while the form is being filled in.
 */
function statusText(state: SendState, local: LocalState, words: FormWords): string {
  if (local === "unchecked") {
    return words.unchecked;
  }
  if (local === "unavailable") {
    return words.spamCheckUnavailable;
  }
  const texts: Readonly<Record<SendState, string>> = {
    failed: words.failed,
    idle: "",
    invalid: words.invalid,
    sent: words.sent,
    stale: words.stale,
    tooMany: words.tooMany,
    unverified: words.unverified,
  };
  return texts[state];
}

/**
 * Moves focus to the field the Worker refused, so the visitor lands on its error.
 * @param result Where the last send ended.
 */
function focusRefused(result: SendResult): void {
  if (result.state === "invalid") {
    document.querySelector<HTMLElement>(`#correction-${result.field}`)?.focus();
  }
}

/**
 * Moves focus to the spam check when Send is pressed before it is done, so the visitor lands
 * where the next step is. While the check is not drawn (still loading, or it could not load)
 * its place is hidden, so focus goes to the status line instead, which reads the status out.
 */
function focusSpamCheck(): void {
  const check = document.querySelector<HTMLElement>(`#${WIDGET_ID}`);
  const target =
    check && check.childElementCount > 0
      ? check
      : document.querySelector<HTMLElement>(".correction-form .form-status");
  target?.focus();
}

/** What the visitor typed, by field. */
type Typed = Readonly<Record<CorrectionField, string>>;

/** Nothing typed yet. */
const EMPTY_FIELDS: Typed = { evidence: "", message: "", name: "" };

/**
 * Whether two sets of typed fields are the same.
 * @param one The first.
 * @param other The second.
 * @returns True when every field matches.
 */
function sameTyped(one: Typed, other: Typed): boolean {
  return CORRECTION_FIELDS.every((key) => one[key] === other[key]);
}

/** The typed fields, what the last send posted of them, and the form they are typed into. */
interface Typing {
  readonly fields: () => Typed;
  /** A signal setter; what it returns is not used. */
  readonly setFields: (fields: Typed) => unknown;
  readonly sent: () => Typed;
  readonly form: () => HTMLFormElement | undefined;
}

/**
 * Empties the form once a correction went through, so the visitor can write another without
 * reloading; but only when nothing was typed after Send, so no unsent words are lost.
 * @param typing The typed fields, what was sent, and the form.
 */
function clearIfSent(typing: Typing): void {
  if (sameTyped(typing.fields(), typing.sent())) {
    typing.setFields(EMPTY_FIELDS);
    typing.form()?.reset();
  }
}

/** What the spam check's handlers set. */
type SpamCheckSetters = Readonly<{
  setToken: (token: string) => unknown;
  setLocal: (local: LocalState) => unknown;
  setUnavailable: (unavailable: boolean) => unknown;
}>;

/**
 * The spam check's handlers: a token makes the form ready (and the check available again);
 * failing to load or erroring makes it unavailable.
 * @param set The setters.
 * @returns The handlers.
 */
function spamCheckHandlers(
  set: SpamCheckSetters,
): Pick<CorrectionFormState, "onToken" | "onUnavailable"> {
  return {
    onToken: (value): void => {
      set.setToken(value);
      if (value !== "") {
        set.setLocal("ready");
        set.setUnavailable(false);
      }
    },
    onUnavailable: (): void => {
      set.setUnavailable(true);
    },
  };
}

/**
 * Follows where each send ends: focus moves to a refused field, and the form is emptied once a
 * correction went through.
 * @param result Where the last send ended.
 * @param clear Empties the form.
 */
function followSends(result: () => SendResult, clear: () => void): void {
  createEffect(result, focusRefused);
  createEffect(
    () => result().state === "sent",
    (sent) => {
      if (sent) {
        clear();
      }
    },
  );
}

/** What the typed fields take: the topic line's id, errors and the input handler. */
interface FieldsState {
  /** The topic line's id when the form is about one map location, else empty. */
  readonly topicId: string;
  readonly error: (key: CorrectionField) => string;
  readonly onField: (key: CorrectionField, value: string) => void;
}

/** The form's state, as the form reads it. */
interface CorrectionFormState {
  readonly fields: FieldsState;
  /** True while a send is in flight. */
  readonly blocked: () => boolean;
  /** How many sends began, so the spam check starts again after each. */
  readonly rounds: () => number;
  readonly status: () => string;
  readonly unavailable: () => boolean;
  readonly onToken: (token: string) => void;
  readonly onUnavailable: () => void;
  readonly submit: () => void;
}

/** What the fields' state reads. */
type FieldsSource = Readonly<{
  result: () => SendResult;
  topic: () => FormTopic;
  setField: (key: CorrectionField, value: string) => void;
}>;

/**
 * The typed fields' state: the topic line's id, and each field's error.
 * @param source What it reads, and how a field is typed.
 * @param words The form's words.
 * @returns The fields' state.
 */
function fieldsStateOf(source: FieldsSource, words: FormWords): FieldsState {
  return {
    error: (key): string => {
      const result = source.result();
      return result.state === "invalid" && result.field === key
        ? words.fieldErrors[key](CORRECTION_LIMITS[key])
        : "";
    },
    onField: source.setField,
    get topicId(): string {
      return source.topic().label === "" ? "" : TOPIC_ID;
    },
  };
}

/**
 * What the form posts.
 * @param typed What was typed.
 * @param topic What the form is about.
 * @param token The spam check's token.
 * @returns The post.
 */
function postOf(
  typed: Readonly<Record<CorrectionField, string>>,
  topic: FormTopic,
  token: string,
): CorrectionPost {
  return {
    ...typed,
    [TOKEN_FIELD]: token,
    cityId: topic.cityId,
    missionType: topic.missionType,
    sourceId: topic.sourceId,
    topic: topic.label === "" ? "general" : "map-location",
  };
}

/**
 * The corrections form's state: what was typed, the spam check's token, and where the send
 * stands. Send is refused locally while a send is in flight, and when there is no token yet, so
 * the Worker sees only posts that can pass. Once a correction went through, the typed fields
 * are emptied (unless more was typed since) and the spam check starts again, so the visitor can
 * send another.
 * @param topic What the form is about.
 * @param words The form's words.
 * @param form The form element, once drawn.
 * @returns The fields' state, the spam check's handlers, the status and the submit.
 */
function useCorrectionForm(
  topic: () => FormTopic,
  words: FormWords,
  form: () => HTMLFormElement | undefined,
): CorrectionFormState {
  const sender = useCorrectionSender();
  const [fields, setFields] = createSignal(EMPTY_FIELDS);
  const [sent, setSent] = createSignal(EMPTY_FIELDS);
  const [token, setToken] = createSignal("");
  const [unavailable, setUnavailable] = createSignal(false);
  const [local, setLocal] = createSignal<LocalState>("ready");
  followSends(sender.result, () => {
    clearIfSent({ fields, form, sent, setFields });
  });
  return {
    blocked: sender.pending,
    fields: fieldsStateOf(
      {
        result: sender.result,
        setField: (key, value) => {
          setFields((now) => ({ ...now, [key]: value }));
        },
        topic,
      },
      words,
    ),
    ...spamCheckHandlers({ setLocal, setToken, setUnavailable }),
    rounds: sender.sends,
    status: (): string =>
      sender.pending() ? words.sending : statusText(sender.result().state, local(), words),
    submit: (): void => {
      if (sender.pending()) {
        return;
      }
      if (token() === "") {
        setLocal(unavailable() ? "unavailable" : "unchecked");
        focusSpamCheck();
        return;
      }
      setLocal("ready");
      setSent(fields());
      sender.send(postOf(fields(), topic(), token()));
    },
    unavailable,
  };
}

export { TOPIC_ID, useCorrectionForm };
