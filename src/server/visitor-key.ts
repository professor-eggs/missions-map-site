/** How many 16-bit groups make the /64 network an IPv6 visitor is usually given. */
const NETWORK_GROUPS = 4;
/** The groups in a full IPv6 address. */
const ALL_GROUPS = 8;
/** An IPv4 address written inside IPv6 (::ffff:203.0.113.9). */
const MAPPED_IPV4 = /^::ffff:(?<ipv4>\d{1,3}(?:\.\d{1,3}){3})$/iu;

/**
 * The groups of an IPv6 address with `::` expanded, each in lower case without leading zeros.
 * @param address The address.
 * @returns The eight groups.
 */
function ipv6Groups(address: string): readonly string[] {
  const halves = address.toLowerCase().split("::");
  const [head = "", tail = ""] = halves;
  const compressed = halves.length > 1;
  const before = head === "" ? [] : head.split(":");
  const after = tail === "" ? [] : tail.split(":");
  const zeros = Array.from({ length: ALL_GROUPS - before.length - after.length }, () => "0");
  return [...before, ...(compressed ? zeros : []), ...after].map((group) =>
    group.replace(/^0+(?=.)/u, ""),
  );
}

/**
 * What the corrections rate limit counts a visitor by. An IPv4 address is its own key. An IPv6
 * visitor is counted by its /64 network, since one person usually holds a whole /64 and could
 * otherwise take a fresh address for every send. A visitor with no address shares one key.
 * @param ip The visitor's address (CF-Connecting-IP), or empty.
 * @returns The key.
 */
function visitorKey(ip: string): string {
  if (ip === "") {
    return "unknown";
  }
  const mapped = MAPPED_IPV4.exec(ip);
  if (mapped) {
    return mapped.groups?.["ipv4"] ?? ip;
  }
  if (!ip.includes(":")) {
    return ip;
  }
  return `${ipv6Groups(ip).slice(0, NETWORK_GROUPS).join(":")}::/64`;
}

export { visitorKey };
