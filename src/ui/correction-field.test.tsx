import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";

import { CorrectionField } from "@/ui/correction-field.tsx";

describe("correction field", () => {
  it("marks a refused field, and takes the mark and the error away again", () => {
    expect.hasAssertions();
    const host = document.createElement("div");
    const [error, setError] = createSignal("Please give a web address starting with https://.");
    const dispose = render(
      () => (
        <CorrectionField
          id="f"
          label="Source"
          context=""
          hint=""
          error={error()}
          kind="url"
          required
          maxLength={500}
          autocomplete="url"
          onInput={() => {
            setError("");
          }}
        />
      ),
      host,
    );
    const input = host.querySelector("input");
    const marked = [input?.getAttribute("aria-invalid"), input?.getAttribute("aria-describedby")];
    setError("");
    flush();
    expect([
      ...marked,
      input?.hasAttribute("aria-invalid"),
      input?.hasAttribute("aria-describedby"),
      host.querySelectorAll("#f-error").length,
    ]).toStrictEqual(["true", "f-error", false, false, 0]);
    dispose();
  });
});
