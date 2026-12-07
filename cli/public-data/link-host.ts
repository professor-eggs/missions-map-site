/** The host of a link, read one way everywhere: lower case, without a trailing dot. */

/**
 * The host of a link.
 * @param url A link that parses.
 * @returns Its host in lower case, without a trailing dot.
 */
function hostOf(url: string): string {
  return new URL(url).hostname.toLowerCase().replace(/\.$/u, "");
}

/**
 * Whether a host is one of Google's sites on any country domain (google.com, www.google.ca,
 * maps.google.co.jm and so on).
 * @param host A host from hostOf.
 * @returns True for a Google host.
 */
function isGoogleHost(host: string): boolean {
  return host.split(".").includes("google");
}

export { hostOf, isGoogleHost };
