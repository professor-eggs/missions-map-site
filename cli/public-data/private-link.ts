/*
 * Which evidence links point at private material and so stay out of the public copy: Google
 * documents, forms and spreadsheets (Maps links are public), and the project's private
 * repositories on GitHub.
 */

import { hostOf, isGoogleHost } from "./link-host.ts";
import { PRIVATE_REPOSITORIES, PRIVATE_REPOSITORY_PATTERN } from "./private-repositories.ts";

/** The only public Google links: Maps search and place links on www.google.com. */
const PUBLIC_GOOGLE_HOST = "www.google.com";
const PUBLIC_GOOGLE_PATHS = ["/maps/search", "/maps/place"] as const;
/** Google's file and API domains, whose every link is private. */
const PRIVATE_DOMAINS = ["googleusercontent.com", "googleapis.com"] as const;
/** Short links, which can hide a private form or document. Every subdomain counts too. */
const SHORT_LINK_DOMAINS = [
  "forms.gle",
  "goo.gl",
  "g.co",
  "g.page",
  "bit.ly",
  "tinyurl.com",
] as const;
/** File-sharing and workspace hosts, whose links are private documents. */
const SHARING_DOMAINS = [
  "dropbox.com",
  "dropboxusercontent.com",
  "1drv.ms",
  "onedrive.live.com",
  "sharepoint.com",
  "notion.so",
  "notion.site",
  "airtable.com",
  "box.com",
  "icloud.com",
  "mega.nz",
] as const;
/** Query parameters that carry an access key. */
const KEY_PARAMETERS = /^(?:token|key|sig|signature|access_token|auth|x-amz-signature)$/iu;
/** GitHub hosts whose paths start with owner/name. */
const GITHUB_HOSTS = new Set([
  "github.com",
  "www.github.com",
  "raw.githubusercontent.com",
  "codeload.github.com",
]);
/** GitHub's API host, whose repository paths start with repos/owner/name. */
const GITHUB_API_HOST = "api.github.com";
/** Gists can be secret, so none is public evidence. */
const GIST_HOSTS = new Set(["gist.github.com", "gist.githubusercontent.com"]);
const PRIVATE_REPOSITORY_SET: ReadonlySet<string> = new Set(PRIVATE_REPOSITORIES);
/**
 * Whether a host is a domain or one of its subdomains.
 * @param host The lower-case host.
 * @param domains The domains.
 * @returns True when the host is under one of them.
 */
function isUnder(host: string, domains: readonly string[]): boolean {
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

/**
 * Whether a link is a public Google Maps search or place link.
 * @param host The lower-case host.
 * @param pathname The link's path.
 * @returns True for a Maps search or place link.
 */
function isPublicMapsLink(host: string, pathname: string): boolean {
  return (
    host === PUBLIC_GOOGLE_HOST &&
    PUBLIC_GOOGLE_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

/**
 * Whether a Google link is anything other than a public Maps link.
 * @param host The lower-case host.
 * @param pathname The link's path.
 * @returns True for a private Google document, form or file.
 */
function isPrivateGoogle(host: string, pathname: string): boolean {
  const google = isGoogleHost(host) || isUnder(host, PRIVATE_DOMAINS);
  return google && !isPublicMapsLink(host, pathname);
}

/**
 * Whether a GitHub link points into one of the project's private repositories.
 * @param host The lower-case host.
 * @param pathname The link's path.
 * @returns True for a link into a private repository.
 */
function isPrivateRepository(host: string, pathname: string): boolean {
  const segments = pathname.toLowerCase().split("/").filter(Boolean);
  const start = host === GITHUB_API_HOST && segments[0] === "repos" ? 1 : 0;
  if (!GITHUB_HOSTS.has(host) && start === 0) {
    return false;
  }
  const [owner = "", name = ""] = segments.slice(start);
  return PRIVATE_REPOSITORY_SET.has(`${owner}/${name.replace(/\.git$/u, "")}`);
}

/**
 * Whether a link carries credentials: a user name, a password or an access key.
 * @param url The link, which parses.
 * @returns True when it does.
 */
function hasCredentials(url: string): boolean {
  const { hash, password, searchParams, username } = new URL(url);
  const keyed = [...searchParams.keys()].some((name) => KEY_PARAMETERS.test(name));
  // A fragment can hold a key (Mega, OAuth tokens); a text fragment (#:~:text=) only highlights.
  const fragment = hash.replace(/^#:~:text=.*$/u, "");
  return username !== "" || password !== "" || keyed || fragment.includes("=");
}

/**
 * Whether a host and path are private material.
 * @param host The lower-case host.
 * @param pathname The link's path.
 * @returns True for private material.
 */
function isPrivatePlace(host: string, pathname: string): boolean {
  return (
    isUnder(host, SHORT_LINK_DOMAINS) ||
    isUnder(host, SHARING_DOMAINS) ||
    GIST_HOSTS.has(host) ||
    isPrivateGoogle(host, pathname) ||
    isPrivateRepository(host, pathname)
  );
}

/** How many times a wrapped link is decoded, for links encoded more than once. */
const DECODE_PASSES = 3;

/**
 * The path and query of a link, percent-decoded until they stop changing.
 * @param url A link that parses.
 * @returns The decoded text, or "" when it does not decode.
 */
function decodedTail(url: string): string {
  const { pathname, search } = new URL(url);
  let text = `${pathname}${search}`;
  for (let pass = 0; pass < DECODE_PASSES; pass += 1) {
    try {
      text = decodeURIComponent(text);
    } catch {
      return "";
    }
  }
  return text;
}

/** Any domain name of the private, sharing, short-link or Google lists, written anywhere. */
const NAMED_DOMAIN = new RegExp(
  String.raw`(?:^|[^\w-])(?:[\w-]+\.)*(?:google\.[a-z]{2,}(?:\.[a-z]{2})?|${[
    ...PRIVATE_DOMAINS,
    ...SHORT_LINK_DOMAINS,
    ...SHARING_DOMAINS,
  ]
    .map((domain) => domain.replaceAll(".", String.raw`\.`))
    .join("|")})(?![\w-])`,
  "iu",
);
/** The private repositories, written anywhere. */
const NAMED_REPOSITORY = new RegExp(PRIVATE_REPOSITORY_PATTERN, "iu");

/**
 * Whether a link wraps another link (an archive copy, a redirect) or names a private or Google
 * domain in its path or query. Fails closed: such a link is never published, whether or not the
 * wrapped link has a scheme, because a wrapped Google link would carry Google's listing text past
 * the Maps rewrite and a wrapped private link would leak.
 * @param url A link that parses.
 * @returns True when it does.
 */
function wrapsPrivateLink(url: string): boolean {
  const tail = decodedTail(url);
  return (
    tail === "" ||
    /(?:https?:)?\/\//iu.test(tail) ||
    NAMED_DOMAIN.test(tail) ||
    NAMED_REPOSITORY.test(tail)
  );
}

/**
 * Whether an evidence link points at private material.
 * @param url The link.
 * @returns True for private material, or for a value that is not a web link.
 */
function isPrivateLink(url: unknown): boolean {
  if (typeof url !== "string" || !URL.canParse(url)) {
    return true;
  }
  const parsed = new URL(url);
  if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || hasCredentials(url)) {
    return true;
  }
  return wrapsPrivateLink(url) || isPrivatePlace(hostOf(url), parsed.pathname);
}

export { isPrivateLink };
