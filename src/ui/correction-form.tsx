import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { CORRECTION_LIMITS as LIMITS } from "@/domain/correction-limits.ts";
import { CorrectionField } from "@/ui/correction-field.tsx";
import { TOPIC_ID, useCorrectionForm } from "@/ui/correction-form-state.ts";
import type { FormTopic } from "@/ui/form-topic.ts";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import { TurnstileWidget } from "@/ui/turnstile-widget.tsx";

/** The GitHub issue form for corrections, for visitors who prefer to write there. */
const GITHUB_ISSUE =
  "https://github.com/professor-eggs/missions-map-site/issues/new?template=correction.yml";

/** What the typed fields take: the topic line's id, errors and the input handler. */
type FieldsProps = ReturnType<typeof useCorrectionForm>["fields"];

/**
 * What the visitor says should change, and a source for it. When the form is about one map
 * location, the message reads the topic line first and its hint asks about that location.
 * @param props The topic line's id, the errors and the input handler.
 * @returns The two fields.
 */
function ChangeFields(props: FieldsProps): JSX.Element {
  const words = useMessages().correctionForm;
  return (
    <>
      <CorrectionField
        id="correction-message"
        label={words.messageLabel}
        context={props.topicId}
        hint={props.topicId === "" ? words.messageHint : words.messageHintTopic}
        error={props.error("message")}
        kind="textarea"
        required
        maxLength={LIMITS.message}
        autocomplete="off"
        onInput={(value) => {
          props.onField("message", value);
        }}
      />
      <CorrectionField
        id="correction-evidence"
        label={words.evidenceLabel}
        context=""
        hint={words.evidenceHint}
        error={props.error("evidence")}
        kind="url"
        required={false}
        maxLength={LIMITS.evidence}
        autocomplete="url"
        onInput={(value) => {
          props.onField("evidence", value);
        }}
      />
    </>
  );
}

/**
 * Who is writing: a name, which is optional. The form asks for no email address.
 * @param props The errors and the input handler.
 * @returns The field.
 */
function ContactFields(props: FieldsProps): JSX.Element {
  const words = useMessages().correctionForm;
  return (
    <CorrectionField
      id="correction-name"
      label={words.nameLabel}
      context=""
      hint=""
      error={props.error("name")}
      kind="text"
      required={false}
      maxLength={LIMITS.name}
      autocomplete="name"
      onInput={(value) => {
        props.onField("name", value);
      }}
    />
  );
}

/**
 * The Send button and the status line. The button stays focusable while a send is in flight
 * (aria-disabled, not disabled), so focus never drops to the page.
 * @param props Whether sending is blocked, and the status text.
 * @returns The button and the status line.
 */
function FormActions(props: Readonly<{ blocked: boolean; status: string }>): JSX.Element {
  const words = useMessages().correctionForm;
  return (
    <div class="form-actions">
      <button type="submit" aria-disabled={props.blocked ? "true" : "false"}>
        {words.send}
      </button>
      <p role="status" class="form-status" tabindex="-1">
        {props.status}
      </p>
    </div>
  );
}

/**
 * The corrections form: the typed fields and the spam check. Opened from a city card's
 * "suggest a map location", it says which map location it is about and sends that along. A
 * GitHub issue form is offered beside it. The spam check starts again with each send, since
 * the Worker spends its token.
 * @param props What the form is about.
 * @returns The form.
 */
function CorrectionForm(props: Readonly<{ topic: FormTopic }>): JSX.Element {
  const words = useMessages().correctionForm;
  const drawn: { element?: HTMLFormElement } = {};
  const form = useCorrectionForm(
    () => props.topic,
    words,
    () => drawn.element,
  );
  return (
    <form
      ref={(element) => {
        drawn.element = element;
      }}
      class="correction-form"
      aria-labelledby="corrections-title"
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
    >
      <Show when={props.topic.label !== ""}>
        <p id={TOPIC_ID} class="form-topic">
          {props.topic.label}
        </p>
      </Show>
      <ChangeFields {...form.fields} />
      <ContactFields {...form.fields} />
      <TurnstileWidget
        label={words.spamCheck}
        round={form.rounds()}
        onToken={form.onToken}
        onUnavailable={form.onUnavailable}
      />
      {/* Always on the page, so screen readers announce the text when it appears. */}
      <p class="form-unavailable" role="status">
        {form.unavailable() ? words.spamCheckUnavailable : ""}
      </p>
      <FormActions blocked={form.blocked()} status={form.status()} />
      <p class="form-alternative">
        <a href={GITHUB_ISSUE}>{words.githubLink}</a>
      </p>
    </form>
  );
}

export { CorrectionForm };
