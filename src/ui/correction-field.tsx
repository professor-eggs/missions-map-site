import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

/** One field of the corrections form. Empty hint, error or context means none. */
interface CorrectionFieldProps {
  readonly id: string;
  readonly label: string;
  /** The id of a line outside the field that it is about, read first (the form's topic). */
  readonly context: string;
  /** Help under the label, read with the field. */
  readonly hint: string;
  /** Why the Worker refused this field, shown under it and read with it. */
  readonly error: string;
  readonly kind: "text" | "url" | "textarea";
  readonly required: boolean;
  readonly maxLength: number;
  readonly autocomplete: string;
  readonly onInput: (value: string) => void;
}

/** What describes a field. */
type Described = Pick<CorrectionFieldProps, "id" | "context" | "hint" | "error">;

/**
 * The ids of the text that describes a field, for aria-describedby: its context, hint and
 * error, in reading order.
 * @param field The field.
 * @returns The ids, space-separated; empty when there are none, so the attribute is left out.
 */
function describedBy(field: Described): string {
  return [
    field.context,
    field.hint === "" ? "" : `${field.id}-hint`,
    field.error === "" ? "" : `${field.id}-error`,
  ]
    .filter((part) => part !== "")
    .join(" ");
}

/**
 * The attributes that tie a control to its descriptions and mark it when it was refused. Empty
 * descriptions leave the attribute out, so no control points at nothing.
 * @param field The field.
 * @returns The attributes.
 */
function describing(
  field: Described,
): Readonly<{ "aria-describedby"?: string; "aria-invalid"?: "true" }> {
  const ids = describedBy(field);
  return {
    ...(ids === "" ? {} : { "aria-describedby": ids }),
    ...(field.error === "" ? {} : { "aria-invalid": "true" }),
  };
}

/**
 * The field's control: a text area for the message, an input otherwise.
 * @param props The field.
 * @returns The control.
 */
function FieldControl(props: CorrectionFieldProps): JSX.Element {
  return (
    <Show
      when={props.kind === "textarea"}
      fallback={
        <input
          id={props.id}
          name={props.id}
          type={props.kind}
          required={props.required}
          maxlength={props.maxLength}
          autocomplete={props.autocomplete}
          {...describing(props)}
          onInput={(event) => {
            props.onInput(event.currentTarget.value);
          }}
        />
      }
    >
      <textarea
        id={props.id}
        name={props.id}
        rows="6"
        required={props.required}
        maxlength={props.maxLength}
        {...describing(props)}
        onInput={(event) => {
          props.onInput(event.currentTarget.value);
        }}
      />
    </Show>
  );
}

/**
 * A labelled field with its hint and error tied to it, so a screen reader reads them
 * together.
 * The browser checks required fields and web addresses before the form is sent.
 * @param props The field.
 * @returns The field.
 */
function CorrectionField(props: CorrectionFieldProps): JSX.Element {
  return (
    <div class="field">
      <label for={props.id}>{props.label}</label>
      <Show when={props.hint !== ""}>
        <p id={`${props.id}-hint`} class="field-hint">
          {props.hint}
        </p>
      </Show>
      <FieldControl {...props} />
      <Show when={props.error !== ""}>
        <p id={`${props.id}-error`} class="field-error">
          {props.error}
        </p>
      </Show>
    </div>
  );
}

export { CorrectionField };
