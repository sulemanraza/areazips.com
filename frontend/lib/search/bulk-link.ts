/**
 * Share links of a bulk list: "#bulk" opens the bulk tab with the example;
 * "#bulk&list=…&from=…" also brings the user's own list (when it is short
 * enough for a link). Pure, tested.
 */

import { SHARE_LIST_MAX_CHARS } from "@/lib/site";

/** Hash for a bulk list, or null when the list is too long for a link. */
export function bulkHash(list: string, from = ""): string | null {
  const text = list.trim();
  if (text.length > SHARE_LIST_MAX_CHARS) return null;
  const q = new URLSearchParams();
  if (text) q.set("list", text);
  if (from.trim()) q.set("from", from.trim());
  const rest = q.toString();
  return rest ? `#bulk&${rest}` : "#bulk";
}

/** Read a bulk hash: null if it is not one; list / from null when not given. */
export function readBulkHash(
  hash: string,
): { list: string | null; from: string | null } | null {
  if (hash !== "#bulk" && !hash.startsWith("#bulk&")) return null;
  const q = new URLSearchParams(hash.slice("#bulk".length));
  const list = q.get("list")?.slice(0, SHARE_LIST_MAX_CHARS) ?? null;
  return { list, from: q.get("from")?.slice(0, 20) ?? null };
}

/** This page's link + `rest` ("#bulk…", optionally after "?u=km"); browser only, bulk lists travel in the hash. */
export function pageLink(hash: string): string {
  return `${window.location.origin}${window.location.pathname}${hash}`;
}
