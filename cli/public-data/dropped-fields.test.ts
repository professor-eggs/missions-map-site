import { describe, expect, it } from "vitest";

import { droppedFields } from "./dropped-fields.ts";

describe("fields left out of the public copy", () => {
  it("names a field the copy does not have, at any depth", () => {
    expect.hasAssertions();
    const original = {
      missions: [{ city_id: "x", evidence: [{ phone: "1", url: "u" }], opened: "2020" }],
    };
    const copy = { missions: [{ city_id: "x", evidence: [{ url: "u" }] }] };
    expect(droppedFields(original, copy)).toStrictEqual([
      "missions[].evidence[].phone",
      "missions[].opened",
    ]);
  });

  it("does not report notes, which are left out on purpose", () => {
    expect.hasAssertions();
    const original = [{ capital: { name: "A", note: "n" }, id: "x", notes: "n" }];
    const copy = [{ capital: { name: "A" }, id: "x" }];
    expect(droppedFields(original, copy)).toStrictEqual([]);
  });
});
