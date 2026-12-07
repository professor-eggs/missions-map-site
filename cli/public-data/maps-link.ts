/*
 * Google Maps evidence links carry Google's own name for the place in their search text, which
 * is Google listing text and must not be published. The public copy keeps only the place id,
 * which pins the same place; a Maps link without a place id has nothing else to keep.
 */

import { hostOf, isGoogleHost } from "./link-host.ts";

const MAPS_HOST = "www.google.com";
const MAPS_PATH = "/maps/";
const SEARCH = "https://www.google.com/maps/search/";

/**
 * The public form of an evidence link that is already known to be public.
 * @param url The link.
 * @param recordPlaceId The place id of the mission or claim the link is evidence for, or "".
 * @returns The link, a Maps link cut down to its place id, or "" for any other Google link,
 *   including a Maps link to a place other than the record's own (fails closed: a Google link
 *   is never published as it is).
 */
function publicMapsLink(url: string, recordPlaceId: string): string {
  const host = hostOf(url);
  if (!isGoogleHost(host)) {
    return url;
  }
  const parsed = new URL(url);
  const placeId = parsed.searchParams.get("query_place_id") ?? "";
  const pinned = placeId !== "" && placeId === recordPlaceId;
  if (host !== MAPS_HOST || !parsed.pathname.startsWith(MAPS_PATH) || !pinned) {
    return "";
  }
  const link = new URL(SEARCH);
  link.searchParams.set("api", "1");
  // Google requires a query; the place id stands in, and query_place_id decides the place.
  link.searchParams.set("query", placeId);
  link.searchParams.set("query_place_id", placeId);
  return link.toString();
}

export { publicMapsLink };
