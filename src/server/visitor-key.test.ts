import { describe, expect, it } from "vitest";

import { visitorKey } from "./visitor-key.ts";

describe("visitorKey", () => {
  it("keeps an IPv4 address, and reads one written inside IPv6", () => {
    expect.hasAssertions();
    expect([visitorKey("203.0.113.9"), visitorKey("::ffff:203.0.113.9")]).toStrictEqual([
      "203.0.113.9",
      "203.0.113.9",
    ]);
  });

  it("counts every address in one IPv6 /64 together, however it is written", () => {
    expect.hasAssertions();
    const keys = [
      "2001:db8::1",
      "2001:DB8:0:0:ffff::2",
      "2001:0db8:0000:0000:1:2:3:4",
      "2001:db8:0:0:0:0:0:0",
    ].map((ip) => visitorKey(ip));
    expect(new Set(keys)).toStrictEqual(new Set(["2001:db8:0:0::/64"]));
  });

  it("tells different IPv6 networks apart, and shares one key when there is no address", () => {
    expect.hasAssertions();
    expect([visitorKey("2001:db8:0:1::1"), visitorKey("::1"), visitorKey("")]).toStrictEqual([
      "2001:db8:0:1::/64",
      "0:0:0:0::/64",
      "unknown",
    ]);
  });
});
